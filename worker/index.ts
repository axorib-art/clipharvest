import { handleApi } from "./core.ts";

interface Env {
  ASSETS: { fetch: (request: Request) => Promise<Response> };
  SITE_URL?: string;
}

/**
 * Cloudflare Worker entry point.
 * wrangler.jsonc routes only /api/* here (run_worker_first); every other
 * request is served from Workers Static Assets without invoking the
 * Worker, which keeps the site inside the free tier at any traffic level
 * for page views.
 */
export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    if (url.pathname.startsWith("/api/")) {
      try {
        return await handleApi(request);
      } catch {
        return new Response(
          JSON.stringify({ error: "Something went wrong checking that link. Please try again." }),
          {
            status: 500,
            headers: {
              "content-type": "application/json; charset=utf-8",
              "cache-control": "no-store",
              "x-content-type-options": "nosniff",
            },
          },
        );
      }
    }
    return env.ASSETS.fetch(request);
  },
};
