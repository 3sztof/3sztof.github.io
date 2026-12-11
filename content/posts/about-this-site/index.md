---
title: "About This Site"
date: 2026-03-09
draft: false
description: "How this site is built and deployed"
aliases: ["/about/page/"]
categories: ["Development"]
tags: ["about", "hugo", "blowfish", "github", "static-site", "nodejs", "github-actions", "web-development"]
---

This page was made with [Hugo](https://gohugo.io/) and [Blowfish](https://blowfish.page/), and is deployed on [GitHub Pages](https://pages.github.com/).

## Building Static Websites with Blowfish and Hugo

### Setup Process

While [Hugo](https://gohugo.io/) is the core framework that powers this site, Blowfish provides a convenient CLI tool called `blowfish-tools` that simplifies the setup process.

1. **Install prerequisites**:
   - First, [install Node.js](https://nodejs.org/) on your local machine
   - [Install Hugo](https://gohugo.io/installation/) as it's required by Blowfish

2. **Install Blowfish Tools**:
   ```bash
   npm install -g blowfish-tools
   ```

3. **Create a new site**:
   ```bash
   blowfish new site your-site-name
   cd your-site-name
   ```
   This command automatically initializes Git, installs the Blowfish theme, and sets up the recommended configuration.

4. **Create content**:
   ```bash
   blowfish new post "My First Post"
   ```
   This command creates a new post with the proper front matter already configured.

5. **Preview your site locally**:
   ```bash
   blowfish serve
   ```
   This starts the development server with live reload enabled.

For more detailed instructions and additional features, see the [Blowfish documentation](https://blowfish.page/docs/getting-started/). The Blowfish CLI tool makes it much easier to get started while still leveraging the full power of Hugo under the hood.

## Publishing on GitHub Pages

This site is deployed using GitHub Pages with a GitHub Actions workflow. The source code is available at [3sztof/3sztof.github.io](https://github.com/3sztof/3sztof.github.io).

### How It Works

1. **Repository Structure**:
   - `main` branch: Contains the source code (Hugo content, configuration, etc.)
   - `gh-pages` branch: Contains the generated static site that GitHub serves

2. **GitHub Actions Workflow**:
   - When changes are pushed to the `main` branch, a GitHub Actions workflow automatically:
     1. Checks out the code
     2. Sets up Hugo
     3. Builds the site
     4. Deploys the generated static files to the `gh-pages` branch

3. **Setting Up Your Own**:
   - Create a repository named `username.github.io`
   - Push your Hugo site to the `main` branch
   - Create a GitHub Actions workflow file at `.github/workflows/hugo.yml`
   - Configure GitHub Pages to serve from the `gh-pages` branch

For a complete example, check out the [workflow configuration in this site's repository](https://github.com/3sztof/3sztof.github.io).

This setup provides a smooth workflow where you only need to focus on creating content in the `main` branch, and the deployment happens automatically whenever you push changes.

## Customizations

This site includes several customizations on top of the standard Blowfish theme:

### Animated Background

The homepage features a custom animated background using a modified `traffic.svg` with colors matched to the Marvel theme palette - muted blues, soft golds, and occasional pinks.

### Hero Layout with Background

A custom `hero.html` partial combines the hero card layout with an animated full-page background, giving the best of both layouts.

### Keyboard Shortcuts

- **Ctrl+K / Cmd+K**: Open search (in addition to the default `/` key)
- **Esc**: Close search
- **Arrow keys**: Navigate search results

### Theme as Git Submodule

The Blowfish theme is managed as a Git submodule rather than copied directly into the repository, making updates easier and keeping the repo clean.

## Built with AI Assistance

Much of this site's configuration, customization, and content was developed with the help of [Opencode](https://github.com/opencode-ai/opencode) running Claude models on AWS Bedrock. The AI assisted with theme customization, layout modifications, SVG color adjustments, Hugo template overrides, and content drafting.

## Following This Site

There are two ways to stay up to date with new posts:

- **RSS feed** - available at [`/index.xml`](/index.xml) and linked in the footer. Works with any feed reader.
- **Email** - the form in the footer sends one email per new post. See [Privacy](/privacy/) for what is stored.

## Advanced Setup

Everything above runs on a free `username.github.io` site. This section covers the extras on top: a custom domain, privacy-friendly analytics, view and like counters, and the email newsletter. All of it fits in free plans.

### Custom domain on Cloudflare

The domain `3sztof.dev` is registered and hosted on Cloudflare (DNS only), and GitHub Pages still serves the site:

1. Add `static/CNAME` containing the domain and set `baseURL` in the Hugo config.
2. On Cloudflare, add the four GitHub Pages `A` records (`185.199.108-111.153`) and `AAAA` records for the apex, plus a `www` CNAME to `username.github.io`. Leave them **DNS only** (grey cloud) so GitHub can issue the certificate.
3. In the repository's **Settings → Pages**, set the custom domain and enable **Enforce HTTPS** once the certificate is ready.

GitHub then redirects `username.github.io/any/path` to the same path on the new domain.

### Analytics

[Cloudflare Web Analytics](https://developers.cloudflare.com/web-analytics/) replaces Google Analytics. It sets no cookies and needs no consent banner. Because the site isn't proxied through Cloudflare, the beacon script is added by hand in `layouts/partials/extend-head.html`, with the site token from the Web Analytics dashboard in `params.toml`.

[Google Search Console](https://search.google.com/search-console) is verified with a DNS `TXT` record and has the sitemap submitted. It's independent of the analytics choice.

### Views, likes and the newsletter

A small Cloudflare Worker in [`workers/blog-api`](https://github.com/3sztof/3sztof.github.io/tree/main/workers/blog-api) runs on `api.3sztof.dev`:

- **Counters**: Blowfish's view and like counters normally use Firebase. `assets/js/counters.js` keeps the theme's markup and calls the Worker instead, which stores one number per page in a [D1](https://developers.cloudflare.com/d1/) database restricted to the EU.
- **Signup**: the footer form posts to the Worker, protected by [Turnstile](https://developers.cloudflare.com/turnstile/). The Worker stores the address in D1 and emails a signed confirmation link (double opt-in).
- **Sending**: after each deploy, the `Newsletter` GitHub Actions workflow calls the Worker, which reads the RSS feed and emails subscribers about new posts through [Resend](https://resend.com/). A daily cron catches anything missed and resumes sends that hit the free plan's 100-emails-a-day limit.
- **Unsubscribing**: every email has a signed unsubscribe link and one-click `List-Unsubscribe` headers. Unsubscribing deletes the address.

Emails are sent from `news@blog.3sztof.dev`. [Cloudflare Email Routing](https://developers.cloudflare.com/email-routing/) forwards replies to that address to a personal inbox, and `blog.3sztof.dev` itself redirects to the main site.

### Rebuilding it

```bash
cd workers/blog-api
wrangler d1 create blog-api --jurisdiction=eu      # put the id in wrangler.toml
wrangler d1 migrations apply blog-api --remote
wrangler secret put RESEND_API_KEY                 # Resend API key
wrangler secret put TURNSTILE_SECRET               # from the Turnstile widget
wrangler secret put TOKEN_SECRET                   # any long random string
wrangler secret put NEWSLETTER_SECRET              # same value as the GitHub secret
wrangler deploy
```

Then add the sending domain in Resend (it lists the `DKIM`, `SPF` and `MX` records to create on Cloudflare), enable Email Routing for the subdomain, and set `NEWSLETTER_SECRET` as a GitHub Actions secret. `node scripts/preview.mjs` renders the email templates locally.
