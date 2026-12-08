# ClipHarvest

A complete, rights-first social media downloader website built to run
entirely on free tiers: **Next.js (static export) + TypeScript + Tailwind
CSS**, served by **Cloudflare Workers Static Assets**, with a small
**Cloudflare Worker** API for link checking.

## The honest functionality model

ClipHarvest does not scrape platforms or bypass logins/DRM — those methods
violate platform terms and break constantly. Instead:

| Input | What happens |
|---|---|
| Direct media file link you control (`.mp4`, `.mp3`, `.webm`, …) | Validated, then downloaded browser-direct from its host. Instant, original quality, nothing proxied or stored. |
| TikTok / Reddit / X / YouTube page link | Validated; public title/author/thumbnail read via the platform's **official oEmbed endpoint**; authorised save options shown. No file extraction (no public API permits it). |
| Instagram / Facebook / Pinterest page link | Validated; authorised save/archive guidance shown. No file extraction (no public API; scraping prohibited). |
| Anything else | Honest error explaining what is supported. |

The provider registry (`worker/providers.ts`) is modular: when a platform
offers a permitted integration, add it there — the UI and API contract stay
the same.

## Pages

Homepage, 9 tool pages (TikTok, Instagram, Facebook, Pinterest, Reddit,
X/Twitter, YouTube tools, Video, Audio), guides index + 7 how-to guides,
About, Contact, Privacy Policy, Terms of Service, DMCA/Copyright Policy,
Disclaimer, custom 404. Every page has unique content, metadata, canonical
URL, Open Graph tags, breadcrumbs and JSON-LD (WebApplication / FAQPage /
Article / BreadcrumbList where appropriate). `sitemap.xml` and `robots.txt`
are generated at build time.

## Quick start

```bash
npm install
npm run dev          # Next.js dev server (UI only; /api needs the Worker)
npm run build        # static export to out/
npm run preview      # build + wrangler dev (full site incl. /api)
npm test             # API unit tests (Node test runner)
npm run check:site   # post-build SEO/link integrity check
npm run typecheck
```

## Deploy (free)

See [DEPLOYMENT.md](DEPLOYMENT.md) for the exact GitHub + Cloudflare steps.
Short version: connect the repo to Cloudflare Workers (build command
`npm run build`, deploy command `npx wrangler deploy`), set
`NEXT_PUBLIC_SITE_URL` to your `*.workers.dev` origin, and redeploy.

## Configuration

- `NEXT_PUBLIC_SITE_URL` — canonical origin used for metadata/sitemap.
  **Must** be set to the real deployed origin before production builds.
- Advertising: Adsterra units in `src/components/AdsterraAd.tsx`
  (728x90 header desktop-only, native banner on the homepage,
  300x250 in guide articles). No popunders.
- Contact email lives in `src/lib/site.ts` (`CONTACT_EMAIL`).

## Security

HTTPS-only URLs, no embedded credentials, no non-standard ports, private/
loopback/link-local hosts rejected, server never fetches user-supplied URLs
(only fixed official oEmbed endpoints, encoded, 4s timeout, no redirects),
same-origin POST enforcement, body size limits, per-IP rate limiting,
security headers via `public/_headers`. For production hardening, add a
Cloudflare rate-limiting rule on `/api/*` (free tier includes one rule).

## Architecture

See [ARCHITECTURE.md](ARCHITECTURE.md).

## Brand assets

The official ClipHarvest logo and favicon (provided by the owner, used
unmodified) live in `src/assets/` as base64 text; `scripts/prepare-assets.mjs`
decodes them into `public/` (logo, favicon.ico/PNGs, Apple Touch Icon,
manifest icons, OG image) before every build. Platform brand glyphs come
from the free `simple-icons` package via `src/components/PlatformIcon.tsx`.
