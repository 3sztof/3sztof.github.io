// Email and page templates. Email HTML uses tables and inline styles because
// most email clients ignore <style> blocks and modern CSS layout.

const BG = "#0f172a";
const CARD = "#ffffff";
const TEXT = "#1e293b";
const MUTED = "#64748b";
const ACCENT = "#d81159"; // Blowfish "marvel" primary-500
const FONT = "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif";

export function esc(s) {
  return String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
}

function layout({ preheader, inner, footer }) {
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="light"><meta name="supported-color-schemes" content="light"><title></title></head>
<body style="margin:0;padding:0;background:${BG};">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;">${esc(preheader)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${BG};">
<tr><td align="center" style="padding:32px 16px;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;">
    <tr><td style="padding:0 4px 16px;font-family:${FONT};font-size:14px;font-weight:600;letter-spacing:.04em;color:#cbd5e1;">
      KRZYSZTOF'S BLOG
    </td></tr>
    <tr><td style="background:${CARD};border-radius:12px;overflow:hidden;">${inner}</td></tr>
    <tr><td style="padding:16px 4px;font-family:${FONT};font-size:12px;line-height:18px;color:#94a3b8;">${footer}</td></tr>
  </table>
</td></tr></table>
</body></html>`;
}

export function renderPostEmail({ title, link, description, image, unsubUrl, siteUrl }) {
  const img = image
    ? `<a href="${esc(link)}"><img src="${esc(image)}" width="560" alt="" style="display:block;width:100%;max-width:560px;height:auto;border:0;"></a>`
    : "";
  const inner = `${img}
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td style="padding:28px 28px 32px;font-family:${FONT};">
  <p style="margin:0 0 8px;font-size:12px;font-weight:600;letter-spacing:.06em;color:${ACCENT};">NEW POST</p>
  <h1 style="margin:0 0 14px;font-size:24px;line-height:30px;color:${TEXT};">
    <a href="${esc(link)}" style="color:${TEXT};text-decoration:none;">${esc(title)}</a></h1>
  ${description ? `<p style="margin:0 0 24px;font-size:16px;line-height:25px;color:#334155;">${esc(description)}</p>` : ""}
  <a href="${esc(link)}" style="display:inline-block;background:${ACCENT};color:#ffffff;font-size:15px;font-weight:600;text-decoration:none;padding:12px 22px;border-radius:8px;">Read the post</a>
</td></tr></table>`;
  const footer = `You subscribed to new posts on <a href="${esc(siteUrl)}" style="color:#cbd5e1;">3sztof.dev</a>.
<a href="${esc(unsubUrl)}" style="color:#cbd5e1;">Unsubscribe</a> · <a href="${esc(siteUrl)}/privacy/" style="color:#cbd5e1;">Privacy</a>`;
  const text = `New post: ${title}\n\n${description ? description + "\n\n" : ""}Read it: ${link}\n\n--\nUnsubscribe: ${unsubUrl}\nPrivacy: ${siteUrl}/privacy/\n`;
  return { html: layout({ preheader: description || title, inner, footer }), text };
}

export function renderConfirmEmail({ confirmUrl, siteUrl }) {
  const inner = `<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td style="padding:28px;font-family:${FONT};">
  <h1 style="margin:0 0 14px;font-size:22px;line-height:28px;color:${TEXT};">Confirm your subscription</h1>
  <p style="margin:0 0 24px;font-size:16px;line-height:25px;color:#334155;">Someone (hopefully you) asked to get an email when a new post is published on 3sztof.dev. Click the button to confirm. The link expires in 48 hours.</p>
  <a href="${esc(confirmUrl)}" style="display:inline-block;background:${ACCENT};color:#ffffff;font-size:15px;font-weight:600;text-decoration:none;padding:12px 22px;border-radius:8px;">Confirm subscription</a>
  <p style="margin:24px 0 0;font-size:13px;line-height:20px;color:${MUTED};">If you didn't ask for this, ignore this email. Your address will be deleted within a week.</p>
</td></tr></table>`;
  const footer = `<a href="${esc(siteUrl)}/privacy/" style="color:#cbd5e1;">Privacy</a>`;
  const text = `Confirm your subscription to new posts on 3sztof.dev:\n${confirmUrl}\n\nThe link expires in 48 hours. If you didn't ask for this, ignore this email; your address will be deleted within a week.\n`;
  return { html: layout({ preheader: "Confirm your subscription to 3sztof.dev", inner, footer }), text };
}

export function renderMigrationEmail({ unsubUrl, siteUrl }) {
  const inner = `<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td style="padding:28px;font-family:${FONT};">
  <h1 style="margin:0 0 14px;font-size:22px;line-height:28px;color:${TEXT};">The newsletter has moved</h1>
  <p style="margin:0 0 16px;font-size:16px;line-height:25px;color:#334155;">You subscribed to new posts on my blog through follow.it. I've replaced follow.it with a small self-hosted setup, so new-post emails now come from this address, without any ads.</p>
  <p style="margin:0 0 16px;font-size:16px;line-height:25px;color:#334155;">The blog has also moved to <a href="${esc(siteUrl)}" style="color:${ACCENT};">3sztof.dev</a>. Nothing else changes for you. If you'd rather not get these emails, the unsubscribe link below deletes your address.</p>
  <p style="margin:0;font-size:16px;line-height:25px;color:#334155;">Thanks for reading,<br>Krzysztof</p>
</td></tr></table>`;
  const footer = `<a href="${esc(unsubUrl)}" style="color:#cbd5e1;">Unsubscribe</a> · <a href="${esc(siteUrl)}/privacy/" style="color:#cbd5e1;">Privacy</a>`;
  const text = `The newsletter has moved\n\nYou subscribed to new posts on my blog through follow.it. I've replaced follow.it with a small self-hosted setup, so new-post emails now come from this address, without any ads. The blog has also moved to ${siteUrl}.\n\nThanks for reading,\nKrzysztof\n\n--\nUnsubscribe: ${unsubUrl}\n`;
  return { html: layout({ preheader: "New-post emails now come from 3sztof.dev", inner, footer }), text };
}

export function renderPage({ title, body, siteUrl }) {
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex"><title>${esc(title)} · 3sztof.dev</title></head>
<body style="margin:0;background:${BG};font-family:${FONT};color:#e2e8f0;">
<main style="max-width:520px;margin:12vh auto;padding:32px;background:#1e293b;border-radius:12px;">
<h1 style="margin:0 0 12px;font-size:24px;">${esc(title)}</h1>
<div style="font-size:16px;line-height:25px;color:#cbd5e1;">${body}</div>
<p style="margin:28px 0 0;"><a href="${esc(siteUrl)}" style="color:#f68cb2;">&larr; Back to 3sztof.dev</a></p>
</main></body></html>`;
}
