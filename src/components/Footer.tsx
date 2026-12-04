import Link from "next/link";
import { GUIDES, LEGAL_PAGES, TOOLS } from "@/lib/content";
import { SITE_NAME, SITE_TAGLINE } from "@/lib/site";
import AdPlaceholder from "./AdPlaceholder";
import { Logo } from "./Header";
import PlatformIcon, { SOCIAL_PLATFORMS } from "./PlatformIcon";

export default function Footer() {
  return (
    <footer className="border-t border-slate-200 bg-slate-50">
      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
        <AdPlaceholder slot="footer" />
        <div className="grid gap-10 md:grid-cols-[1.4fr_1fr_1fr_1fr]">
          <div>
            <Logo className="h-12 w-auto" />
            <p className="mt-3 max-w-xs text-sm leading-relaxed text-slate-600">
              {SITE_TAGLINE}. Official integrations, honest limits, and no
              scraping — built for creators who keep their own work.
            </p>
            <ul className="mt-5 flex flex-wrap items-center gap-2" aria-label="Supported platforms">
              {SOCIAL_PLATFORMS.map((platform) => {
                const tool = TOOLS.find((t) => t.platform === platform);
                if (!tool) return null;
                return (
                  <li key={platform}>
                    <Link
                      href={`/${tool.slug}/`}
                      aria-label={`${tool.shortName} downloader`}
                      title={`${tool.shortName} downloader`}
                      className="flex h-9 w-9 items-center justify-center rounded-full border border-slate-200 bg-white shadow-sm transition hover:border-emerald-300 hover:shadow"
                    >
                      <PlatformIcon platform={platform} className="h-4 w-4" />
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
          <nav aria-label="Tools">
            <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-900">Tools</h2>
            <ul className="mt-3 space-y-2 text-sm">
              {TOOLS.map((tool) => (
                <li key={tool.slug}>
                  <Link href={`/${tool.slug}/`} className="text-slate-600 hover:text-emerald-800">
                    {tool.name}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
          <nav aria-label="Guides">
            <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-900">Guides</h2>
            <ul className="mt-3 space-y-2 text-sm">
              <li>
                <Link href="/guides/" className="text-slate-600 hover:text-emerald-800">
                  All how-to guides
                </Link>
              </li>
              {GUIDES.slice(0, 5).map((guide) => (
                <li key={guide.slug}>
                  <Link href={`/guides/${guide.slug}/`} className="text-slate-600 hover:text-emerald-800">
                    {guide.h1}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
          <nav aria-label="Company and legal">
            <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-900">Company</h2>
            <ul className="mt-3 space-y-2 text-sm">
              {LEGAL_PAGES.map((page) => (
                <li key={page.slug}>
                  <Link href={`/${page.slug}/`} className="text-slate-600 hover:text-emerald-800">
                    {page.h1}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        </div>
        <p className="mt-10 border-t border-slate-200 pt-6 text-xs leading-relaxed text-slate-500">
          © {new Date().getFullYear()} {SITE_NAME}. Independent tool — not
          affiliated with TikTok, Meta, Pinterest, Reddit, X Corp. or Google.
          Download only content you own or are authorised to save.
        </p>
      </div>
    </footer>
  );
}
