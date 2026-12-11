# Operating the site

Internal notes for agents and maintainers: how the site runs, how to change it safely, and the traps already hit. The public write-up is the "Advanced Setup" section of [About This Site](../content/posts/about-this-site/index.md). No secrets live here, only where they are kept.

## How it fits together

| Piece | Where | Notes |
| --- | --- | --- |
| Site | GitHub Pages, `gh-pages` branch, built by `.github/workflows/gh-pages.yml` | Custom domain `3sztof.dev` via `static/CNAME`. `3sztof.github.io/*` redirects to the same path. |
| DNS and domain | Cloudflare zone `3sztof.dev` (Free plan, Cloudflare Registrar) | Apex `A`/`AAAA` and `www` CNAME point at GitHub Pages and stay **DNS only**. |
| Counters and newsletter | Worker `workers/blog-api` on `api.3sztof.dev` and `blog-api.3sztof.workers.dev` | D1 database `blog-api` (id `61753ecb-e392-4d2b-8201-4a10295a320c`, EU jurisdiction). Daily cron at 09:00 UTC. |
| Email sending | Resend, domain `blog.3sztof.dev`, region `eu-west-1` | Sender `news@blog.3sztof.dev`. Open and click tracking off. |
| Replies | Cloudflare Email Routing on `blog.3sztof.dev` | `news@blog.3sztof.dev` forwards to the owner's Proton inbox. |
| Signup spam protection | Turnstile widget "3sztof.dev newsletter" | Site key in `config/_default/params.toml` (`blogApi.turnstileSitekey`). |
| Analytics | Cloudflare Web Analytics, site tag `e459fc62545e468798e0394006942c9c` | Beacon added by hand in `layouts/partials/extend-head.html`; auto-install is off. |
| Search | Google Search Console domain property `3sztof.dev` | Verified by the `google-site-verification` TXT record. Sitemap submitted. |
| Redirect | `blog.3sztof.dev/*` → `https://3sztof.dev/*` (301) | Cloudflare Redirect Rule on a proxied `AAAA 100::` placeholder. |

The other DNS records: `send.blog` (`MX`, SPF `TXT`), `rsend.blog` (CNAME) and `resend._domainkey.blog` are Resend's. The `MX` and SPF `TXT` on `blog` are Email Routing's. `_dmarc` is `p=none`. `photos.3sztof.dev` is an unrelated Cloudflare Tunnel with its own firewall rule.

## Secrets

| Secret | Stored in | Used by |
| --- | --- | --- |
| `RESEND_API_KEY` | Worker secret; owner's copy in `~/.config/resend/key` | Worker, to send email |
| `TURNSTILE_SECRET` | Worker secret (shown once at widget creation; rotate the widget secret in the dashboard if lost) | Worker, to verify signups |
| `TOKEN_SECRET` | Worker secret | HMAC for confirm and unsubscribe links. **Rotating it breaks every unsubscribe link in sent emails.** |
| `NEWSLETTER_SECRET` | Worker secret and GitHub Actions secret, same value | `Newsletter` workflow calling `POST /newsletter/run` |

Secrets can't be read back from either store. To rotate `NEWSLETTER_SECRET`, generate a value and pipe it into both `wrangler secret put NEWSLETTER_SECRET` and `gh secret set NEWSLETTER_SECRET` without printing it.

## Runbook

Run from `workers/blog-api/`, logged in with `wrangler login`.

```sh
wrangler deploy                                     # deploy Worker changes
wrangler d1 migrations apply blog-api --remote      # after adding a file in migrations/
wrangler d1 execute blog-api --remote --command "SELECT id, value FROM counters ORDER BY value DESC LIMIT 20"
wrangler d1 execute blog-api --remote --command "SELECT COUNT(*) FROM subscribers WHERE confirmed_at IS NOT NULL"
wrangler tail                                       # live logs
node scripts/preview.mjs                            # render email templates to preview/
```

Newsletter: the `Newsletter` workflow runs after every successful Pages deploy and is safe to re-run. The Worker records each post in `sent_posts` and each recipient in `deliveries`, so nothing is sent twice. To preview, run it manually from the Actions tab with `dry_run` ticked. The `url` input re-announces one post even if it is older than 14 days. The API also accepts `{"mode": "baseline"}`, which marks every post in the feed as sent without sending (use after recreating the database), and `{"mode": "migration"}` for the one-time "newsletter has moved" email, already sent on 11 December 2026.

Removing a subscriber by hand: `DELETE FROM subscribers WHERE email = '...'` and the same on `deliveries`.

## Traps already hit

- **Bot Fight Mode blocks CI.** The zone challenges data-center IPs, so GitHub Actions gets a challenge page from `api.3sztof.dev`. CI calls `blog-api.3sztof.workers.dev`, which skips zone security. Browsers are fine on `api.3sztof.dev`.
- **`extend-head.html` is cached per site.** Blowfish calls it with `partialCached ... .Site`, so `.IsHome` and page fields fail the build. Per-page head content goes in `extend-head-uncached.html`. Site params there are `.Params.x`, not `site.Params.x`.
- **RSS descriptions.** `summaryLength = 0` leaves `.Summary` empty. `layouts/_default/rss.xml` (a copy of the theme's) uses the front-matter `description`, and `config/_default/module.toml` mounts that copy for the retired tag feeds. Every post needs a `description`; the newsletter email uses it as the teaser.
- **Counter ids are Firebase-era.** Elements use `views_<content path>` (for example `views_posts/phonnect/index.md`); the stored id swaps `/` for `-`. Renaming a content file starts its count at zero.
- **Pages outside the feed.** `content/privacy.md` uses `build: list: never` so it stays out of RSS, the sitemap and lists. Only `/posts/` URLs are ever emailed.
- **Minified meta tags.** Hugo's minifier strips attribute quotes, which breaks verifiers that look for an exact string. Use a file in `static/` instead of a meta tag.
- **D1 location is fixed at creation.** `--jurisdiction=eu` can't be added later; recreating means re-importing counters and subscribers.
- **Rate limits are approximate.** The Workers rate-limit binding counts per Cloudflare location and lags a few seconds, so bursts get through before 429s start.
- **Resend free plan: 100 emails a day.** The Worker budgets 90 per day for the newsletter and the cron sends the rest the next day.
- **GitHub Pages records must stay DNS only.** Proxying them interferes with GitHub's certificate renewal.
- **`cf` CLI tokens expire after about an hour.** `cf auth whoami` refreshes them.
- **The owner's network blocks analytics.** `cloudflareinsights.com` and `google-analytics.com` resolve to `0.0.0.0`, so the owner's visits never show and beacon tests need another network.

## Pending

- Around 18 December 2026: delete the Firebase/GCP project `github-io-personal-page` (counters already moved to D1). Keep the Google Analytics property (479962383) for its history.
- After a few weeks of clean sending: change `_dmarc.3sztof.dev` to `p=quarantine`.
- Delete the unused `RESEND_API_KEY` GitHub Actions secret.
