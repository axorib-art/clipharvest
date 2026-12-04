# ClipHarvest — Deployment Guide (100% free tier)

Stack: Next.js static export → Cloudflare Workers Static Assets +
Worker API (`/api/*` only). Page views do not consume Worker requests;
the API runs well inside the Workers free tier (100k requests/day).

## Option A — GitHub + Cloudflare dashboard (recommended)

1. Create a free GitHub account (if needed) and a new repository named
   `clipharvest`.
2. Push this project:
   ```bash
   git init
   git add .
   git commit -m "ClipHarvest initial release"
   git branch -M main
   git remote add origin https://github.com/<your-username>/clipharvest.git
   git push -u origin main
   ```
3. Create a free Cloudflare account at dash.cloudflare.com.
4. Workers & Pages → Create → **Workers** → Connect to Git → select the
   `clipharvest` repository.
5. Build settings:
   - Build command: `npm run build`
   - Deploy command: `npx wrangler deploy`
6. Deploy. Cloudflare assigns a free subdomain like
   `clipharvest.<your-account>.workers.dev`.
7. In the Worker's settings → Variables, add build variable
   `NEXT_PUBLIC_SITE_URL=https://clipharvest.<your-account>.workers.dev`
   (your real origin), then redeploy so canonical URLs, Open Graph tags
   and the sitemap use the correct domain.
8. Verify: open the site, test a direct MP4 link and a TikTok link,
   open `/sitemap.xml` and `/robots.txt`, and check `/api/health`.

## Option B — Wrangler CLI from your computer

```bash
npm install
npx wrangler login          # opens browser; approve with your Cloudflare account
NEXT_PUBLIC_SITE_URL=https://clipharvest.<your-account>.workers.dev npm run deploy
```

(First deploy creates the Worker; note the exact `workers.dev` URL it
prints, set `NEXT_PUBLIC_SITE_URL` to it, and deploy once more.)

## After deployment

- **Google Search Console:** add the `workers.dev` property (URL-prefix),
  verify via HTML tag or DNS if you later attach a domain, submit
  `sitemap.xml`.
- **AdSense:** apply only after the site is live with real content and
  traffic. On approval, set `NEXT_PUBLIC_ADSENSE_CLIENT=ca-pub-…`, add the
  AdSense script + slot IDs in `src/components/AdPlaceholder.tsx`, and
  publish an `ads.txt` with your real publisher ID. Approval is never
  guaranteed; downloader-style sites face extra scrutiny, which is why
  ClipHarvest's rights-first positioning and original guides matter.
- **Custom domain (optional, later):** attach any domain in the Worker
  settings, update `NEXT_PUBLIC_SITE_URL`, redeploy. No code changes.
- **Rate limiting:** add a free Cloudflare rate-limiting rule for
  `/api/*` (e.g. 60 requests/minute/IP) as a second layer over the
  in-Worker limiter.

## Free-tier limits to know

- Workers free: 100,000 Worker requests/day — only `/api/*` counts here.
- Static asset requests: unlimited on the free plan.
- No database or storage is used; D1/R2 are unnecessary for this design.
