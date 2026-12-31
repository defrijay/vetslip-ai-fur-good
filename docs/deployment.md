# Deployment Guide — Cloudflare Free Tier (Zero Paid APIs)

Target hosting: **Cloudflare Workers + Static Assets + D1 SQLite** (free tier keeps the demo online through end of April 2027 at **$0/month** within generous quotas: 100k Worker requests/day, 5M D1 reads/day, 100k D1 writes/day, unlimited static bandwidth).

## Prerequisites
- Free Cloudflare account (`dash.cloudflare.com`)
- Node 22 + npm installed locally

## One-Time Setup

```powershell
npm install
npm run build

# Log in to Cloudflare (opens browser)
npx wrangler login

# Create free D1 database and copy the returned database_id into wrangler.toml
npx wrangler d1 create vetslip-db

# Apply schema migration
npx wrangler d1 migrations apply vetslip-db --remote
```

## Deploy

```powershell
npm run build
npx wrangler deploy
```

Note the live `https://vetslip-ai-fur-good.<your-subdomain>.workers.dev` URL printed by Wrangler.

## Copy Demo Assets to `public/` (Optional Static Serving)

If hosting demo CC0 assets directly inside the static bundle, copy `assets/demo/` to `public/demo-assets/` before running `npm run build` so Cloudflare serves `/demo-assets/*` from the global CDN with zero Worker cost.

## Uptime Verification (Through 30 April 2027)

1. Open the deployed URL in a private/incognito browser window.
2. Verify `GET <url>/api/health` returns `{ "ok": true }`.
3. Add a free monthly/daily HTTP check (e.g., GitHub Actions cron or free UptimeRobot monitor) hitting `/api/health` once every 15-60 minutes.
