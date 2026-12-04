import Link from "next/link";
import type { Faq, ToolPage } from "@/lib/content";
import PlatformIcon from "./PlatformIcon";

export function FaqList({ faqs }: { faqs: Faq[] }) {
  return (
    <div className="divide-y divide-slate-200 rounded-3xl border border-slate-200 bg-white">
      {faqs.map((faq) => (
        <details key={faq.question} className="group px-5 py-4 sm:px-6">
          <summary className="cursor-pointer list-none font-semibold text-slate-900 marker:hidden [&::-webkit-details-marker]:hidden">
            <span className="flex items-center justify-between gap-4">
              {faq.question}
              <span aria-hidden="true" className="text-emerald-700 transition group-open:rotate-45">＋</span>
            </span>
          </summary>
          <p className="mt-2 text-sm leading-relaxed text-slate-600">{faq.answer}</p>
        </details>
      ))}
    </div>
  );
}

export function Breadcrumbs({ items }: { items: { name: string; href?: string }[] }) {
  return (
    <nav aria-label="Breadcrumb" className="text-sm text-slate-500">
      <ol className="flex flex-wrap items-center gap-1.5">
        {items.map((item, index) => (
          <li key={item.name} className="flex items-center gap-1.5">
            {index > 0 && <span aria-hidden="true">/</span>}
            {item.href ? (
              <Link href={item.href} className="hover:text-emerald-800">
                {item.name}
              </Link>
            ) : (
              <span aria-current="page" className="font-medium text-slate-800">{item.name}</span>
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
}

export function ToolCard({ tool }: { tool: ToolPage }) {
  return (
    <Link
      href={`/${tool.slug}/`}
      className="group rounded-3xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:border-emerald-300 hover:shadow-md focus:outline-none focus:ring-2 focus:ring-emerald-600"
    >
      <span className="flex h-11 w-11 items-center justify-center rounded-2xl border border-slate-200 bg-white shadow-sm">
        <PlatformIcon platform={tool.platform} className="h-5 w-5" />
      </span>
      <span className="mt-3 block font-semibold text-slate-900 group-hover:text-emerald-800">{tool.name}</span>
      <span className="mt-1 block text-sm leading-relaxed text-slate-600">
        {tool.description.split(". ")[0]}.
      </span>
    </Link>
  );
}

export function JsonLd({ data }: { data: Record<string, unknown> | Record<string, unknown>[] }) {
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }}
    />
  );
}
