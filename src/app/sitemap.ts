import type { MetadataRoute } from "next";
import { GUIDES, LEGAL_PAGES, TOOLS } from "@/lib/content";
import { SITE_URL } from "@/lib/site";

export const dynamic = "force-static";

export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date();
  const entry = (path: string, priority: number): MetadataRoute.Sitemap[number] => ({
    url: `${SITE_URL}${path}`,
    lastModified: now,
    changeFrequency: "weekly",
    priority,
  });
  return [
    entry("/", 1),
    ...TOOLS.map((tool) => entry(`/${tool.slug}/`, 0.9)),
    entry("/guides/", 0.8),
    ...GUIDES.map((guide) => entry(`/guides/${guide.slug}/`, 0.7)),
    ...LEGAL_PAGES.map((page) => entry(`/${page.slug}/`, 0.4)),
  ];
}
