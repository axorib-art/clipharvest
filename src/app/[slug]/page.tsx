import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ContentBannerAd, PlatformPageAd } from "@/components/AdsterraAd";
import DownloaderForm from "@/components/DownloaderForm";
import PlatformIcon from "@/components/PlatformIcon";
import UploadTool from "@/components/UploadTool";
import { Breadcrumbs, FaqList, JsonLd, ToolCard } from "@/components/ui";
import {
  GUIDES,
  LEGAL_PAGES,
  TOOLS,
  legalBySlug,
  toolBySlug,
  type LegalPage,
  type ToolPage,
} from "@/lib/content";
import { CONTACT_EMAIL, absoluteUrl } from "@/lib/site";

export function generateStaticParams() {
  return [
    ...TOOLS.map((tool) => ({ slug: tool.slug })),
    ...LEGAL_PAGES.map((page) => ({ slug: page.slug })),
  ];
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const page = toolBySlug(slug) ?? legalBySlug(slug);
  if (!page) return {};
  return {
    title: page.title,
    description: page.description,
    alternates: { canonical: absoluteUrl(`/${slug}/`) },
    openGraph: {
      title: page.title,
      description: page.description,
      url: absoluteUrl(`/${slug}/`),
    },
  };
}

function ToolView({ tool }: { tool: ToolPage }) {
  const related = TOOLS.filter((t) => t.slug !== tool.slug).slice(0, 3);
  const guide = GUIDES.find((g) => g.toolSlug === tool.slug);
  return (
    <>
      <JsonLd
        data={[
          {
            "@context": "https://schema.org",
            "@type": "WebApplication",
            name: tool.name,
            url: absoluteUrl(`/${tool.slug}/`),
            applicationCategory: "MultimediaApplication",
            operatingSystem: "Any",
            offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
          },
          {
            "@context": "https://schema.org",
            "@type": "FAQPage",
            mainEntity: tool.faqs.map((faq) => ({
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
              { "@type": "ListItem", position: 2, name: tool.name, item: absoluteUrl(`/${tool.slug}/`) },
            ],
          },
        ]}
      />
      <section className="bg-gradient-to-b from-emerald-50 via-white to-slate-50">
        <div className="mx-auto max-w-4xl px-4 pb-12 pt-8 sm:px-6">
          <Breadcrumbs items={[{ name: "Home", href: "/" }, { name: tool.name }]} />
          <div className="mt-6 text-center">
            <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-3xl border border-slate-200 bg-white shadow-sm">
              <PlatformIcon platform={tool.platform} className="h-7 w-7" title={tool.shortName} />
            </span>
            <h1 className="mt-4 text-4xl font-extrabold tracking-tight text-slate-900">{tool.h1}</h1>
            <p className="mx-auto mt-3 max-w-2xl leading-relaxed text-slate-600">{tool.intro[0]}</p>
          </div>
          <div className="mt-8">
            <DownloaderForm platform={tool.platform} placeholder={tool.placeholder} />
            {tool.slug === "video-downloader" && <UploadTool mode="video" />}
            {tool.slug === "audio-downloader" && <UploadTool mode="audio" />}
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <PlatformPageAd />
      </div>

      <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
        <p className="leading-relaxed text-slate-700">{tool.intro[1]}</p>

        <h2 className="mt-10 text-2xl font-bold tracking-tight text-slate-900">
          How to use the {tool.name}
        </h2>
        <ol className="mt-4 space-y-3">
          {tool.steps.map((step, index) => (
            <li key={step} className="flex gap-3">
              <span aria-hidden="true" className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-emerald-600 text-sm font-bold text-white">
                {index + 1}
              </span>
              <span className="leading-relaxed text-slate-700">{step}</span>
            </li>
          ))}
        </ol>

        <h2 className="mt-10 text-2xl font-bold tracking-tight text-slate-900">What this tool does</h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          {tool.features.map((feature) => (
            <div key={feature.title} className="rounded-3xl border border-slate-200 bg-white p-5">
              <h3 className="font-semibold text-slate-900">{feature.title}</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-600">{feature.text}</p>
            </div>
          ))}
        </div>

        <h2 className="mt-10 text-2xl font-bold tracking-tight text-slate-900">
          Authorised ways to save your {tool.shortName} content
        </h2>
        <ul className="mt-4 list-disc space-y-2 pl-5 leading-relaxed text-slate-700">
          {tool.officialSteps.map((step) => (
            <li key={step}>{step}</li>
          ))}
        </ul>

        <ContentBannerAd />

        <h2 className="mt-10 text-2xl font-bold tracking-tight text-slate-900">Honest limits</h2>
        <ul className="mt-4 list-disc space-y-2 pl-5 leading-relaxed text-slate-700">
          {tool.limits.map((limit) => (
            <li key={limit}>{limit}</li>
          ))}
        </ul>

        {guide && (
          <p className="mt-8 rounded-3xl border border-emerald-200 bg-emerald-50 p-5 text-slate-800">
            Want the full walkthrough? Read our guide:{" "}
            <Link href={`/guides/${guide.slug}/`} className="font-semibold text-emerald-800 underline">
              {guide.h1}
            </Link>
            .
          </p>
        )}

        <h2 className="mt-10 text-2xl font-bold tracking-tight text-slate-900">
          {tool.shortName} downloader FAQs
        </h2>
        <div className="mt-4">
          <FaqList faqs={tool.faqs} />
        </div>

        <h2 className="mt-12 text-2xl font-bold tracking-tight text-slate-900">More tools</h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-3">
          {related.map((t) => (
            <ToolCard key={t.slug} tool={t} />
          ))}
        </div>
      </div>
    </>
  );
}

function LegalView({ page }: { page: LegalPage }) {
  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
      <Breadcrumbs items={[{ name: "Home", href: "/" }, { name: page.h1 }]} />
      <h1 className="mt-6 text-4xl font-extrabold tracking-tight text-slate-900">{page.h1}</h1>
      <p className="mt-4 leading-relaxed text-slate-700">{page.intro}</p>
      {page.sections.map((section) => (
        <section key={section.heading} className="mt-8">
          <h2 className="text-xl font-bold text-slate-900">{section.heading}</h2>
          {section.body.map((paragraph) => (
            <p key={paragraph.slice(0, 40)} className="mt-2 leading-relaxed text-slate-700">
              {paragraph}
            </p>
          ))}
        </section>
      ))}
      {page.slug === "contact-us" && (
        <form
          action={`mailto:${CONTACT_EMAIL}`}
          method="get"
          className="mt-10 rounded-3xl border border-slate-200 bg-white p-6"
        >
          <h2 className="text-lg font-semibold text-slate-900">Send us a message</h2>
          <p className="mt-1 text-sm text-slate-600">
            This opens your email app addressed to {CONTACT_EMAIL}. Never send
            passwords — we will never ask for them.
          </p>
          <label className="mt-4 block text-sm font-medium text-slate-700" htmlFor="contact-subject">
            Subject
          </label>
          <input
            id="contact-subject"
            name="subject"
            required
            maxLength={120}
            className="mt-1 w-full rounded-2xl border border-slate-300 px-4 py-3 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/30"
            placeholder="How can we help?"
          />
          <label className="mt-4 block text-sm font-medium text-slate-700" htmlFor="contact-body">
            Message
          </label>
          <textarea
            id="contact-body"
            name="body"
            required
            rows={6}
            maxLength={4000}
            className="mt-1 w-full rounded-2xl border border-slate-300 px-4 py-3 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/30"
            placeholder="Include the page you were using and the type of link you pasted."
          />
          <button
            type="submit"
            className="mt-4 rounded-2xl bg-emerald-600 px-6 py-3 font-semibold text-white transition hover:bg-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:ring-offset-2"
          >
            Open email draft
          </button>
        </form>
      )}
    </div>
  );
}

export default async function SlugPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const tool = toolBySlug(slug);
  if (tool) return <ToolView tool={tool} />;
  const legal = legalBySlug(slug);
  if (legal) return <LegalView page={legal} />;
  notFound();
}
