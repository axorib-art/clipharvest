import Link from "next/link";
import { TOOLS } from "@/lib/content";
import { SITE_NAME } from "@/lib/site";

export function Logo() {
  return (
    <Link href="/" className="flex items-center gap-2.5" aria-label={`${SITE_NAME} home`}>
      <span aria-hidden="true" className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-600 text-lg font-bold text-white">
        ⬇
      </span>
      <span className="text-lg font-bold tracking-tight text-slate-900">
        Clip<span className="text-emerald-700">Harvest</span>
      </span>
    </Link>
  );
}

export default function Header() {
  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/90 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
        <Logo />
        <nav aria-label="Primary" className="hidden items-center gap-1 md:flex">
          {TOOLS.slice(0, 5).map((tool) => (
            <Link
              key={tool.slug}
              href={`/${tool.slug}/`}
              className="rounded-full px-3 py-1.5 text-sm font-medium text-slate-600 transition hover:bg-emerald-50 hover:text-emerald-800"
            >
              {tool.shortName}
            </Link>
          ))}
          <Link href="/guides/" className="rounded-full px-3 py-1.5 text-sm font-medium text-slate-600 transition hover:bg-emerald-50 hover:text-emerald-800">
            Guides
          </Link>
        </nav>
        <details className="relative md:hidden">
          <summary className="cursor-pointer list-none rounded-full border border-slate-300 px-4 py-1.5 text-sm font-medium text-slate-700 [&::-webkit-details-marker]:hidden">
            Menu
          </summary>
          <nav aria-label="Mobile" className="absolute right-0 top-full z-50 mt-2 w-60 rounded-2xl border border-slate-200 bg-white p-2 shadow-xl">
            {TOOLS.map((tool) => (
              <Link key={tool.slug} href={`/${tool.slug}/`} className="block rounded-xl px-3 py-2 text-sm font-medium text-slate-700 hover:bg-emerald-50">
                {tool.name}
              </Link>
            ))}
            <Link href="/guides/" className="block rounded-xl px-3 py-2 text-sm font-medium text-slate-700 hover:bg-emerald-50">
              How-to guides
            </Link>
          </nav>
        </details>
      </div>
    </header>
  );
}
