// Renders the email templates to HTML files for a browser preview.
// Usage: node scripts/preview.mjs [feed-url]   (default: https://3sztof.dev/index.xml)
import { writeFileSync, mkdirSync } from "node:fs";
import { parseFeed } from "../src/feed.js";
import { renderPostEmail, renderConfirmEmail, renderMigrationEmail } from "../src/email.js";

const feedUrl = process.argv[2] || "https://3sztof.dev/index.xml";
const siteUrl = "https://3sztof.dev";
const unsubUrl = "https://api.3sztof.dev/unsubscribe?t=preview";
const out = new URL("../preview/", import.meta.url);
mkdirSync(out, { recursive: true });

const [post] = parseFeed(await (await fetch(feedUrl)).text()).filter((i) => i.link.includes("/posts/"));
const files = {
  "post.html": renderPostEmail({ ...post, unsubUrl, siteUrl }).html,
  "confirm.html": renderConfirmEmail({ confirmUrl: "https://api.3sztof.dev/confirm?t=preview", siteUrl }).html,
  "migration.html": renderMigrationEmail({ unsubUrl, siteUrl }).html,
};
for (const [name, html] of Object.entries(files)) writeFileSync(new URL(name, out), html);
console.log(`Rendered "${post.title}" and 2 other templates to ${out.pathname}`);
