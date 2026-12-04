import Link from "next/link";
import { TOOLS } from "@/lib/content";

export default function NotFound() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-16 text-center sm:px-6">
      <p className="text-sm font-semibold uppercase tracking-widest text-emerald-700">404</p>
      <h1 className="mt-2 text-4xl font-extrabold tracking-tight text-slate-900">
        This page could not be harvested
      </h1>
      <p className="mt-3 text-slate-600">
        The link may be outdated. Try one of the tools below instead.
      </p>
      <ul className="mt-8 flex flex-wrap justify-center gap-3">
        {TOOLS.map((tool) => (
          <li key={tool.slug}>
            <Link
              href={`/${tool.slug}/`}
              className="rounded-full border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:border-emerald-400 hover:text-emerald-800"
            >
              {tool.name}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
