// blog-api: view/like counters and the newsletter for 3sztof.dev.
//
// Public endpoints (called from the blog, CORS-limited to SITE_ORIGIN):
//   GET  /counters?ids=a,b,c      -> { a: 1, b: 2 }
//   POST /views  { id }           -> { value }
//   POST /likes  { id, delta }    -> { value }      delta is 1 or -1
//   POST /subscribe (form)        -> sends a confirmation email
//   GET  /confirm?t=...           -> marks the subscriber confirmed
//   GET|POST /unsubscribe?t=...   -> deletes the subscriber (POST = RFC 8058 one-click)
// Private endpoint (GitHub Actions, bearer NEWSLETTER_SECRET):
//   POST /newsletter/run { dryRun?, url?, maxNew? }
// Cron: retries deliveries that hit the Resend daily cap.

import { renderPostEmail, renderConfirmEmail, renderMigrationEmail, renderPage, esc } from "./email.js";
import { parseFeed } from "./feed.js";

const ID_RE = /^(views|likes)_[\w .&'()+\/-]{1,200}$/;
const EMAIL_RE = /^[^\s@<>"]{1,64}@[^\s@<>"]{1,190}\.[a-z]{2,}$/i;
const DAY = 86400;
const PENDING_TTL = 7 * DAY;
const CONFIRM_TTL = 2 * DAY;
// Resend free plan: 100 transactional emails/day. Keep headroom for confirmations.
const DAILY_NEWSLETTER_BUDGET = 90;
const MIGRATION_KEY = "migration:follow.it";

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    try {
      if (request.method === "OPTIONS") return cors(env, new Response(null, { status: 204 }));
      switch (`${request.method} ${url.pathname}`) {
        case "GET /counters":
          return cors(env, await getCounters(url, env));
        case "POST /views":
          return cors(env, await bump(request, env, "views"));
        case "POST /likes":
          return cors(env, await bump(request, env, "likes"));
        case "POST /subscribe":
          return await subscribe(request, env);
        case "GET /confirm":
          return await confirm(url, env);
        case "GET /unsubscribe":
        case "POST /unsubscribe":
          return await unsubscribe(request, url, env);
        case "POST /newsletter/run":
          return await newsletterRun(request, env);
        case "GET /":
          return new Response("blog-api", { headers: { "content-type": "text/plain" } });
      }
      return json({ error: "not found" }, 404);
    } catch (err) {
      console.error(err);
      return cors(env, json({ error: "internal error" }, 500));
    }
  },

  // Daily: purge unconfirmed signups, then announce anything the deploy hook missed
  // and resume deliveries that hit the daily cap.
  async scheduled(_event, env, ctx) {
    ctx.waitUntil(purgeStalePending(env).then(() => announce(env, {})));
  },
};

// ---------- counters ----------

async function getCounters(url, env) {
  const ids = (url.searchParams.get("ids") || "").split(",").filter((id) => ID_RE.test(id)).slice(0, 200);
  if (!ids.length) return json({});
  const placeholders = ids.map(() => "?").join(",");
  const { results } = await env.DB.prepare(`SELECT id, value FROM counters WHERE id IN (${placeholders})`)
    .bind(...ids)
    .all();
  const out = Object.fromEntries(ids.map((id) => [id, 0]));
  for (const row of results) out[row.id] = row.value;
  return json(out, 200, { "cache-control": "no-store" });
}

async function bump(request, env, kind) {
  if (!fromSite(request, env)) return json({ error: "forbidden" }, 403);
  const ip = request.headers.get("cf-connecting-ip") || "unknown";
  if (!(await env.COUNTER_LIMIT.limit({ key: `${kind}:${ip}` })).success) return json({ error: "slow down" }, 429);

  const body = await request.json().catch(() => ({}));
  const id = String(body.id || "");
  if (!id.startsWith(`${kind}_`) || !ID_RE.test(id)) return json({ error: "bad id" }, 400);
  const delta = kind === "likes" && body.delta === -1 ? -1 : 1;

  const row = await env.DB.prepare(
    `INSERT INTO counters (id, value) VALUES (?1, MAX(?2, 0))
     ON CONFLICT(id) DO UPDATE SET value = MAX(value + ?2, 0)
     RETURNING value`,
  )
    .bind(id, delta)
    .first();
  return json({ value: row.value });
}

// ---------- subscribe / confirm / unsubscribe ----------

async function subscribe(request, env) {
  const ip = request.headers.get("cf-connecting-ip") || "unknown";
  const form = await request.formData().catch(() => null);
  const email = String(form?.get("email") || "").trim().toLowerCase();
  const token = String(form?.get("cf-turnstile-response") || "");

  if (!(await env.SUBSCRIBE_LIMIT.limit({ key: ip })).success)
    return page(env, "Too many attempts", "Please wait a minute and try again.", 429);
  if (!EMAIL_RE.test(email) || email.length > 254)
    return page(env, "That address doesn't look right", "Please go back and check the email address.", 400);
  if (!(await verifyTurnstile(env, token, ip)))
    return page(env, "Verification failed", "The anti-spam check didn't pass. Please go back and try again.", 400);

  const now = epoch();
  const existing = await env.DB.prepare("SELECT created_at, confirmed_at FROM subscribers WHERE email = ?")
    .bind(email)
    .first();

  // Same response in every case, so the form can't be used to probe who is subscribed.
  const done = () =>
    page(env, "Check your inbox", "If the address is valid, a confirmation link is on its way. It expires in 48 hours.");

  if (existing?.confirmed_at) return done();
  // At most one confirmation email per address per day.
  if (existing && now - existing.created_at < DAY) return done();

  await env.DB.prepare(
    `INSERT INTO subscribers (email, created_at) VALUES (?1, ?2)
     ON CONFLICT(email) DO UPDATE SET created_at = ?2 WHERE confirmed_at IS NULL`,
  )
    .bind(email, now)
    .run();

  const t = await signToken(env, "confirm", email, now + CONFIRM_TTL);
  const confirmUrl = `${env.API_ORIGIN}/confirm?t=${t}`;
  const res = await sendEmails(env, [
    { from: env.SENDER, to: [email], subject: "Confirm your subscription", ...renderConfirmEmail({ confirmUrl, siteUrl: env.SITE_ORIGIN }) },
  ]);
  if (!res.ok) console.error("confirmation send failed", res.status);
  return done();
}

async function confirm(url, env) {
  const email = await verifyToken(env, "confirm", url.searchParams.get("t"));
  if (!email) return page(env, "Link expired", "This confirmation link is invalid or expired. Please subscribe again.", 400);
  const r = await env.DB.prepare("UPDATE subscribers SET confirmed_at = COALESCE(confirmed_at, ?2) WHERE email = ?1")
    .bind(email, epoch())
    .run();
  if (!r.meta.changes) return page(env, "Link expired", "This confirmation link is no longer valid. Please subscribe again.", 400);
  return page(env, "You're subscribed", "You'll get an email when a new post is published. Every email has an unsubscribe link.");
}

async function unsubscribe(request, url, env) {
  const email = await verifyToken(env, "unsub", url.searchParams.get("t"));
  if (!email) return page(env, "Invalid link", "This unsubscribe link isn't valid.", 400);
  // GET from a link-preview bot shouldn't unsubscribe; show a button. POST does the work.
  if (request.method === "GET") {
    return page(
      env,
      "Unsubscribe?",
      `<form method="post"><button type="submit" style="padding:10px 18px;font-size:16px;cursor:pointer">Unsubscribe ${esc(email)}</button></form>`,
      200,
      true,
    );
  }
  await env.DB.batch([
    env.DB.prepare("DELETE FROM subscribers WHERE email = ?").bind(email),
    env.DB.prepare("DELETE FROM deliveries WHERE email = ?").bind(email),
  ]);
  return page(env, "Unsubscribed", "Your address has been deleted. You won't get any more emails.");
}

// ---------- newsletter ----------

async function newsletterRun(request, env) {
  const auth = request.headers.get("authorization") || "";
  if (!env.NEWSLETTER_SECRET || !timingSafeEqual(auth, `Bearer ${env.NEWSLETTER_SECRET}`))
    return json({ error: "unauthorized" }, 401);

  const opts = await request.json().catch(() => ({}));
  const dryRun = opts.dryRun !== false;
  const maxNew = Math.min(Number(opts.maxNew ?? 1), 3);

  // One-time "the newsletter has moved" email, tracked like a post so it's sent once.
  if (opts.mode === "migration") {
    const subscribers = (await env.DB.prepare("SELECT COUNT(*) AS n FROM subscribers WHERE confirmed_at IS NOT NULL").first()).n;
    if (dryRun) return json({ dryRun: true, mode: "migration", subscribers });
    await env.DB.prepare("INSERT OR IGNORE INTO sent_posts (url, data, created_at) VALUES (?, ?, ?)")
      .bind(MIGRATION_KEY, JSON.stringify({ kind: "migration" }), epoch())
      .run();
    return json({ mode: "migration", subscribers, delivered: await deliverPending(env) });
  }

  const result = await announce(env, opts, dryRun, maxNew);
  return json(result, result.error ? 502 : 200);
}

async function announce(env, opts, dryRun = false, maxNew = 1) {
  const feedRes = await fetch(env.FEED_URL, { cf: { cacheTtl: 0 }, headers: { "cache-control": "no-cache" } });
  if (!feedRes.ok) return { error: `feed fetch failed: ${feedRes.status}` };
  let items = parseFeed(await feedRes.text()).filter((i) => i.link.startsWith(`${env.SITE_ORIGIN}/posts/`));
  if (opts.url) items = items.filter((i) => i.link === opts.url);

  if (opts.url && !items.length) return { error: "url not in feed" };

  // Marks every post currently in the feed as announced, without sending. Run once at setup.
  if (opts.mode === "baseline") {
    if (dryRun) return { dryRun: true, mode: "baseline", wouldMark: items.length };
    await env.DB.batch(
      items.map((i) =>
        env.DB.prepare("INSERT OR IGNORE INTO sent_posts (url, data, created_at, completed_at) VALUES (?1, ?2, ?3, ?3)").bind(
          i.link,
          JSON.stringify(i),
          epoch(),
        ),
      ),
    );
    return { mode: "baseline", marked: items.length };
  }

  const known = new Set((await env.DB.prepare("SELECT url FROM sent_posts").all()).results.map((r) => r.url));
  // Safety net: never mail posts older than 14 days (unless a url is given explicitly).
  const cutoff = Date.now() - 14 * DAY * 1000;
  const fresh = items.filter((i) => !known.has(i.link) && (opts.url || i.date >= cutoff)).slice(0, maxNew);

  const subscribers = (await env.DB.prepare("SELECT COUNT(*) AS n FROM subscribers WHERE confirmed_at IS NOT NULL").first()).n;
  if (dryRun) return { dryRun: true, subscribers, wouldAnnounce: fresh.map((i) => ({ title: i.title, url: i.link })) };

  for (const item of fresh) {
    await env.DB.prepare("INSERT OR IGNORE INTO sent_posts (url, data, created_at) VALUES (?, ?, ?)")
      .bind(item.link, JSON.stringify(item), epoch())
      .run();
  }
  const delivered = await deliverPending(env);
  return { announced: fresh.map((i) => i.link), subscribers, delivered };
}

// Sends every not-yet-delivered (post, subscriber) pair, within today's budget.
async function deliverPending(env) {
  const posts = (
    await env.DB.prepare("SELECT url, data FROM sent_posts WHERE completed_at IS NULL ORDER BY created_at").all()
  ).results;
  let budget = DAILY_NEWSLETTER_BUDGET;
  let delivered = 0;

  for (const post of posts) {
    const item = JSON.parse(post.data);
    const { results: pending } = await env.DB.prepare(
      `SELECT s.email FROM subscribers s
       WHERE s.confirmed_at IS NOT NULL
         AND NOT EXISTS (SELECT 1 FROM deliveries d WHERE d.url = ?1 AND d.email = s.email)
       LIMIT ?2`,
    )
      .bind(post.url, budget)
      .all();

    if (!pending.length) {
      await env.DB.prepare("UPDATE sent_posts SET completed_at = ? WHERE url = ?").bind(epoch(), post.url).run();
      continue;
    }

    for (let i = 0; i < pending.length; i += 100) {
      const chunk = pending.slice(i, i + 100);
      const emails = await Promise.all(
        chunk.map(async ({ email }) => {
          const unsubUrl = `${env.API_ORIGIN}/unsubscribe?t=${await signToken(env, "unsub", email)}`;
          const migration = item.kind === "migration";
          return {
            from: env.SENDER,
            to: [email],
            subject: migration ? "The newsletter has moved" : item.title,
            headers: {
              "List-Unsubscribe": `<${unsubUrl}>`,
              "List-Unsubscribe-Post": "List-Unsubscribe=One-Click",
            },
            ...(migration
              ? renderMigrationEmail({ unsubUrl, siteUrl: env.SITE_ORIGIN })
              : renderPostEmail({ ...item, unsubUrl, siteUrl: env.SITE_ORIGIN })),
          };
        }),
      );
      const res = await sendEmails(env, emails, `${post.url}:${i}:${chunk[0].email}`);
      if (!res.ok) {
        // 429 = daily cap reached; the cron picks up the rest tomorrow.
        console.error("newsletter batch failed", res.status, await res.text());
        return delivered;
      }
      await env.DB.batch(
        chunk.map(({ email }) =>
          env.DB.prepare("INSERT OR IGNORE INTO deliveries (url, email, sent_at) VALUES (?, ?, ?)").bind(post.url, email, epoch()),
        ),
      );
      delivered += chunk.length;
      budget -= chunk.length;
    }
    if (budget <= 0) break;
  }
  return delivered;
}

async function purgeStalePending(env) {
  await env.DB.prepare("DELETE FROM subscribers WHERE confirmed_at IS NULL AND created_at < ?")
    .bind(epoch() - PENDING_TTL)
    .run();
}

// ---------- helpers ----------

async function sendEmails(env, emails, idempotencyKey) {
  const single = emails.length === 1;
  return fetch(single ? "https://api.resend.com/emails" : "https://api.resend.com/emails/batch", {
    method: "POST",
    headers: {
      authorization: `Bearer ${env.RESEND_API_KEY}`,
      "content-type": "application/json",
      ...(idempotencyKey ? { "idempotency-key": idempotencyKey.slice(0, 256) } : {}),
    },
    body: JSON.stringify(single ? emails[0] : emails),
  });
}

async function verifyTurnstile(env, token, ip) {
  if (!token) return false;
  const res = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
    method: "POST",
    body: new URLSearchParams({ secret: env.TURNSTILE_SECRET, response: token, remoteip: ip }),
  });
  const data = await res.json().catch(() => ({}));
  return data.success === true && data.hostname === new URL(env.SITE_ORIGIN).hostname;
}

// Token = base64url(payload).base64url(hmac). Payload = purpose|email|expiry (0 = never).
async function signToken(env, purpose, email, expires = 0) {
  const payload = b64url(new TextEncoder().encode(`${purpose}|${email}|${expires}`));
  return `${payload}.${await hmac(env, payload)}`;
}

async function verifyToken(env, purpose, token) {
  if (!token || !token.includes(".")) return null;
  const [payload, sig] = token.split(".");
  if (!timingSafeEqual(sig, await hmac(env, payload))) return null;
  const [p, email, expires] = new TextDecoder().decode(unb64url(payload)).split("|");
  if (p !== purpose) return null;
  if (Number(expires) && Number(expires) < epoch()) return null;
  return email;
}

async function hmac(env, data) {
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(env.TOKEN_SECRET), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return b64url(new Uint8Array(await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(data))));
}

function timingSafeEqual(a, b) {
  const x = new TextEncoder().encode(a);
  const y = new TextEncoder().encode(b);
  if (x.length !== y.length) return false;
  return crypto.subtle.timingSafeEqual(x, y);
}

function b64url(bytes) {
  return btoa(String.fromCharCode(...bytes)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function unb64url(s) {
  const bin = atob(s.replace(/-/g, "+").replace(/_/g, "/"));
  return Uint8Array.from(bin, (c) => c.charCodeAt(0));
}

function fromSite(request, env) {
  return request.headers.get("origin") === env.SITE_ORIGIN;
}

function cors(env, res) {
  const h = new Headers(res.headers);
  h.set("access-control-allow-origin", env.SITE_ORIGIN);
  h.set("access-control-allow-methods", "GET, POST, OPTIONS");
  h.set("access-control-allow-headers", "content-type");
  h.set("access-control-max-age", "86400");
  h.set("vary", "origin");
  return new Response(res.body, { status: res.status, headers: h });
}

function json(data, status = 200, extra = {}) {
  return new Response(JSON.stringify(data), { status, headers: { "content-type": "application/json", ...extra } });
}

function page(env, title, body, status = 200, rawBody = false) {
  return new Response(renderPage({ title, body: rawBody ? body : esc(body), siteUrl: env.SITE_ORIGIN }), {
    status,
    headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" },
  });
}

function epoch() {
  return Math.floor(Date.now() / 1000);
}
