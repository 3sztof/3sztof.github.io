---
title: "How new posts reach your inbox: replacing follow.it with my own newsletter"
date: 2026-12-14
description: "How a coding agent and a handful of CLIs moved this blog to its own domain, replaced Firebase counters and the follow.it newsletter with one small Cloudflare Worker, and made the new-post emails look like the site. All on free plans."
tags: ["cloudflare", "serverless", "static-site", "hugo", "email", "privacy", "cli", "ai", "agentic-development"]
categories: ["Posts"]
draft: false
---

Until last week, this blog depended on three services I didn't really choose. GitHub Pages served it from `3sztof.github.io`. Firebase, in a Google Cloud project I'd set up in 2025 and barely looked at since, stored the view and like counters. And follow.it sent the new-post emails, wrapped in its own branding and promotions.

Now the blog lives at `3sztof.dev`. A Cloudflare Worker of about 500 lines handles the counters, the signups and the newsletter, and the emails look like the site. Everything runs on free plans. The domain is the only thing I pay for.

The [About This Site](/posts/about-this-site/#advanced-setup) page has the reference setup and the commands to rebuild it. This post is about how the move went: a coding agent did most of it from the terminal, with `cf`, `wrangler`, `gcloud` and `gh`, and the traps I hit on the way.

## Why move at all

The counters worked, but they meant a Firebase browser key in the site config, a Google project for one tiny feature, and Google Analytics on every page. The newsletter worked too, but the emails weren't mine. Readers who subscribed to my blog got an email that looked like follow.it's, with follow.it branding everywhere and promotions for follow.it and other feeds. That's a fair price for a free tier, but I could do better, and still for free.

I wanted three things:

- **One place for everything,** ideally the same account that already holds the domain.
- **No tracking I can't explain** on a privacy page in a few sentences.
- **Emails that look like the blog,** because for subscribers, the email is often the first version of a post they see.

## How it works

### The new setup

| Before | After |
| --- | --- |
| `3sztof.github.io` | `3sztof.dev`, registered and DNS on Cloudflare, still served by GitHub Pages |
| Firebase (Firestore) counters | A Cloudflare Worker with a [D1](https://developers.cloudflare.com/d1/) database, stored in the EU |
| Google Analytics | [Cloudflare Web Analytics](https://developers.cloudflare.com/web-analytics/): no cookies, no consent banner |
| follow.it signup and emails | The same Worker, sending through [Resend](https://resend.com/) from `news@blog.3sztof.dev` |
| Replies to follow.it | [Cloudflare Email Routing](https://developers.cloudflare.com/email-routing/) forwards replies to my inbox |

The site itself didn't move. GitHub Pages still builds and serves it. Cloudflare only answers DNS for the main domain, with the records left "DNS only" so GitHub can renew its certificate. The Worker runs on its own subdomain, `api.3sztof.dev`.

### One Worker, four jobs

The Worker is a single JavaScript file plus an email template file. It does four things:

1. **Counters.** Blowfish, the theme, expects Firebase for views and likes. A small script keeps the theme's markup and calls the Worker instead. Each page gets one row in D1. I kept Firebase's ids, so every old count carried over, including the 1,200 views on my Claude Code post.
2. **Signups.** The footer form posts to the Worker. [Turnstile](https://developers.cloudflare.com/turnstile/) checks that a person sent it. Turnstile only loads when you press Subscribe, and only shows a challenge if it really needs one. The Worker then emails a confirmation link that expires in 48 hours. Unconfirmed addresses are deleted after a week.
3. **Sending.** After every deploy, a GitHub Actions workflow calls the Worker. The Worker reads the RSS feed, finds posts it hasn't announced yet, and emails the subscribers. It records every post and every delivery in D1, so re-running the workflow never sends twice. Resend's free plan allows 100 emails a day, so the Worker sends at most 90 and a daily cron finishes the rest the next morning.
4. **Unsubscribing.** Every email has a signed unsubscribe link, plus the one-click `List-Unsubscribe` headers that Gmail and Apple Mail show as a button. Unsubscribing deletes the address. There's nothing left to keep.

The confirm and unsubscribe links are signed with an HMAC instead of stored tokens, so the database holds nothing but the email address and two timestamps. Resend's open and click tracking is off. The [privacy page](/privacy/) fits on one screen.

### The emails

This is the part I'm happiest with. The new-post email uses the post's own thumbnail, title and description, with the site's crimson as the accent colour:

![The new-post email: the post thumbnail on a white card, a crimson NEW POST label, the title, the description and a Read the post button, on a dark navy background](images/new-post-email.png)

Email HTML is its own small world. Most clients ignore `<style>` blocks and modern layout, so the template is nested tables with inline styles, like websites in 2005. It has a hidden preheader line for the inbox preview and a plain-text version for clients that want one. A script renders every template to HTML files, so I could check them in a browser before anything went to a real inbox.

The confirmation email follows the same design:

![The confirmation email: a white card with Confirm your subscription, a short explanation and a crimson button](images/confirm-email.png)

Because the description in each post's front matter becomes the teaser in the email, a weak description is now visible to subscribers. That's a useful push to write better ones.

## The migration

### Doing it from the terminal

I didn't click through four dashboards. I described what I wanted to a coding agent, and it worked through the CLIs while I watched, approved and answered questions:

- **`gcloud`** to look at the old Google Cloud project: which APIs were on, and what the Firebase browser key was allowed to call. The counter values then came out of Firestore and went into D1.
- **`cf`**, Cloudflare's CLI, for the zone: DNS records, Email Routing rules and addresses, the redirect rule for `blog.3sztof.dev`, and zone settings.
- **`wrangler`** for the Worker: creating the D1 database, applying the schema, importing the counters, setting secrets, deploying, and `wrangler tail` to watch live logs.
- **`gh`** to set the shared secret that the GitHub Actions workflow uses to call the Worker, and to check workflow runs after each push.

Secrets never appeared in the chat. The agent piped generated values straight into `wrangler secret put` and `gh secret set`, so the same value went into both places without being printed.

That's what made the agent useful here. Each step is small and well documented, but there are a lot of them, spread over four products with four sets of docs. The agent kept track of the order, read the docs for each step, and wrote down everything it learned in an operations file in the repo. Any future agent, or I, can read that file before touching DNS or the Worker.

It wasn't hands-off. I made the decisions: which provider, EU storage, no tracking, what the emails should say. I also logged in to every service myself and approved anything destructive.

### Traps I hit

Most of the migration went to plan. These didn't:

- **Bot Fight Mode blocked my own CI.** Cloudflare's free bot protection challenges requests from data-centre IPs. GitHub Actions runners are data-centre IPs, so the deploy workflow got a challenge page instead of the Worker. The fix: the workflow calls the Worker's `workers.dev` address, which skips the zone's security settings. Browsers still use `api.3sztof.dev`.
- **The RSS feed had empty descriptions.** The site sets Hugo's `summaryLength` to 0, which leaves the automatic summary empty, so the feed had nothing for the email teaser. A copy of the theme's RSS template now uses each post's front-matter `description`.
- **I didn't own my subscriber list.** The follow.it emails had worked since April, so I assumed the list was mine. When it was time to migrate, it turned out I had never finished claiming the feed. To export the subscribers, I had to work out follow.it's claim process or contact their support. If you use a hosted newsletter, check that you can export your list before you need to.
- **Some choices are permanent.** D1's EU jurisdiction can only be set when the database is created. Getting that wrong would have meant recreating the database and importing everything again.
- **Short-lived tokens.** The `cf` CLI's login expires after about an hour, which matters when a migration takes a day.

### Moving the subscribers

The last step was moving the follow.it subscribers. After the export, the Worker sent them a one-time "the newsletter has moved" email. It explains the change, says the blog is now at `3sztof.dev`, and has the same one-click unsubscribe as every other email. They didn't need to sign up again.

The old Google Cloud project goes away later this week, once I'm sure nothing still calls it. I'm keeping the Google Analytics property for its history, since I won't be adding any more data to it.

## Was it worth it

For a personal blog, probably more than it needed. But each piece is small, I understand all of it, and it costs nothing to run. The emails look like the blog, the privacy page is short and true, and the whole thing lives in one repository I can read. If I ever move again, the operations file tells the next agent where everything is.

## Subscribe

If you're reading this in your inbox, you're already subscribed. Thank you.

If you're not, press **Subscribe** at the top of any page, or use the [form at the bottom](#newsletter-signup): one email per new post, no tracking, and one click to leave. If you'd rather not give out an email address, the [RSS feed](/index.xml) has the same posts.

## Resources

- [About This Site: Advanced Setup](/posts/about-this-site/#advanced-setup), the reference setup and rebuild commands
- [The `blog-api` Worker](https://github.com/3sztof/3sztof.github.io/tree/main/workers/blog-api) on GitHub
- [Cloudflare Workers](https://developers.cloudflare.com/workers/), [D1](https://developers.cloudflare.com/d1/), [Turnstile](https://developers.cloudflare.com/turnstile/) and [Email Routing](https://developers.cloudflare.com/email-routing/)
- [Resend](https://resend.com/docs)
- [RFC 8058](https://www.rfc-editor.org/rfc/rfc8058), one-click unsubscribe
