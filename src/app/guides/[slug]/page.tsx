import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import AdsterraAd from "@/components/AdsterraAd";
import { Breadcrumbs, FaqList, JsonLd } from "@/components/ui";
import { GUIDES, guideBySlug, toolBySlug } from "@/lib/content";
import { absoluteUrl } from "@/lib/site";

export function generateStaticParams() {
  return GUIDES.map((guide) => ({ slug: guide.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const guide = guideBySlug(slug);
  if (!guide) return {};
  return {
    title: guide.title,
    description: guide.description,
    alternates: { canonical: absoluteUrl(`/guides/${slug}/`) },
    openGraph: {
      title: guide.title,
      description: guide.description,
      url: absoluteUrl(`/guides/${slug}/`),
      type: "article",
    },
  };
}

export default async function GuidePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const guide = guideBySlug(slug);
  if (!guide) notFound();
  const tool = toolBySlug(guide.toolSlug);
  const related = GUIDES.filter((g) => g.slug !== guide.slug).slice(0, 3);

  return (
    <article className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_160px]">
        <div className="min-w-0">
      <JsonLd
        data={[
          {
            "@context": "https://schema.org",
            "@type": "Article",
            headline: guide.h1,
            description: guide.description,
            url: absoluteUrl(`/guides/${guide.slug}/`),
          },
          {
            "@context": "https://schema.org",
            "@type": "FAQPage",
            mainEntity: guide.faqs.map((faq) => ({
              "@type": "Question",
              name: faq.question,
              acceptedAnswer: { "@type": "Answer", text: faq.answer },
            })),
          },
          {
            "@context": "https://schema.org",
            "@type": "BreadcrumbList",
            itemListElement: [
              { "@type": "ListItem", position: 1, name: "Home", item: absoluteUrl("/") },
              { "@type": "ListItem", position: 2, name: "Guides", item: absoluteUrl("/guides/") },
              { "@type": "ListItem", position: 3, name: guide.h1, item: absoluteUrl(`/guides/${guide.slug}/`) },
            ],
          },
        ]}
      />
      <Breadcrumbs
        items={[
          { name: "Home", href: "/" },
          { name: "Guides", href: "/guides/" },
          { name: guide.h1 },
        ]}
      />
      <h1 className="mt-6 text-4xl font-extrabold tracking-tight text-slate-900">{guide.h1}</h1>
      <p className="mt-4 text-lg leading-relaxed text-slate-700">{guide.intro}</p>

      {guide.sections.map((section, index) => (
        <section key={section.heading} className="mt-8">
          <h2 className="text-2xl font-bold tracking-tight text-slate-900">{section.heading}</h2>
          {section.body.map((paragraph) => (
            <p key={paragraph.slice(0, 40)} className="mt-2 leading-relaxed text-slate-700">
              {paragraph}
            </p>
          ))}
          {index === 1 && <AdsterraAd unit="rectangle" />}
        </section>
      ))}

      <AdsterraAd unit="banner468" />

      {tool && (
        <p className="mt-10 rounded-3xl border border-emerald-200 bg-emerald-50 p-5 text-slate-800">
          Ready to check a link? Use the{" "}
          <Link href={`/${tool.slug}/`} className="font-semibold text-emerald-800 underline">
            {tool.name}
          </Link>{" "}
          to validate it safely first.
        </p>
      )}

      <h2 className="mt-10 text-2xl font-bold tracking-tight text-slate-900">Common questions</h2>
      <div className="mt-4">
        <FaqList faqs={guide.faqs} />
      </div>

      <h2 className="mt-12 text-2xl font-bold tracking-tight text-slate-900">More guides</h2>
      <ul className="mt-4 space-y-2">
        {related.map((g) => (
          <li key={g.slug}>
            <Link href={`/guides/${g.slug}/`} className="font-medium text-emerald-800 underline">
              {g.h1}
            </Link>
          </li>
        ))}
      </ul>
        </div>
        <aside className="hidden lg:block" aria-label="Advertisements">
          <div className="sticky top-6 space-y-6">
            <AdsterraAd unit="skyscraper" />
            <AdsterraAd unit="sidebar300" />
          </div>
        </aside>
      </div>
    </article>
  );
}
