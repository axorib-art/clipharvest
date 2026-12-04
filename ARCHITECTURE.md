# ClipHarvest — Architecture

## Decision record (Phase 1 research, 4 Dec 2026)

- Cloudflare now recommends **Workers** (with Static Assets) for new
  projects over Pages; Next.js on Workers is supported via OpenNext
  (existing apps) and vinext (beta). For a content/SEO site whose only
  dynamic surface is one small API, a **Next.js static export + tiny
  Worker** is simpler, faster, and avoids the Workers free-plan 3 MiB
  script-size risk that a full SSR Next.js bundle carries.
- Page views are served as static assets (unlimited, free). The Worker
  script runs only for `/api/*` (`run_worker_first` in `wrangler.jsonc`).
- No database (D1) or object storage (R2) is needed: nothing is stored.
  Adding either now would be cost and complexity without benefit.

## Layout

```
src/app/            Next.js App Router pages (all statically exported)
  page.tsx          Homepage
  [slug]/page.tsx   9 tool pages + 6 legal/company pages (data-driven)
  guides/           Guides index + 7 guide articles
  sitemap.ts        Generated sitemap.xml
  robots.ts         Generated robots.txt
src/components/     Header, Footer, DownloaderForm, AdPlaceholder, UI bits
src/lib/content.ts  All page content (unique per platform — no doorway pages)
src/lib/site.ts     Site name, canonical origin, contact email, AdSense ID
worker/index.ts     Worker entry: /api/* → core, else static assets
worker/core.ts      API logic: validation, SSRF defence, rate limiting,
                    oEmbed metadata, direct-file options (unit-tested)
worker/providers.ts Provider registry — permitted integrations only
tests/              Node test-runner API tests
scripts/            Post-build site/SEO/link checker
```

## API contract

- `GET /api/health` → `{ ok: true, … }`
- `GET /api/platforms` → provider list with honest capability flags
- `POST /api/resolve` `{ url, rightsConfirmed: true }` →
  `{ status: "ready" | "unsupported", platform, message, options[],
     metadata | null, officialSteps[] }`
  Errors: `{ error }` with 400/403/413/415/422/429 as appropriate.

## Adding a permitted integration later

1. Confirm the platform offers an official, documented method whose terms
   allow this use (partner API, oEmbed, authorised download flow).
2. Add/extend the provider in `worker/providers.ts`.
3. If it returns downloadable options, map them to `ResolveOption[]` in
   `worker/core.ts` — the frontend already renders options generically.
4. Add tests proving the endpoint called is the official one and that
   private/login-walled content is never accessed.

## SEO

Unique title/description/canonical/OG per page, semantic headings, single
H1 per page, breadcrumbs + JSON-LD, internal linking between tools and
guides, generated sitemap/robots, static HTML for fast LCP, accessible
forms (labels, aria-live results, focus states, skip link).
