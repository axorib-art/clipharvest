import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Static export: every SEO page is prerendered HTML served by
  // Cloudflare Workers Static Assets (free, unlimited static requests).
  // The only dynamic surface is /api/*, handled by worker/index.ts.
  output: "export",
  trailingSlash: true,
  images: { unoptimized: true },
  poweredByHeader: false,
};

export default nextConfig;
