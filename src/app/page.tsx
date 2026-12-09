import type { Metadata } from "next";
import Link from "next/link";
import AdsterraAd, { ContentBannerAd, SmartlinkAd } from "@/components/AdsterraAd";
import DownloaderForm from "@/components/DownloaderForm";
import PlatformIcon from "@/components/PlatformIcon";
import { FaqList, JsonLd, ToolCard } from "@/components/ui";
import { GUIDES, TOOLS } from "@/lib/content";
import { absoluteUrl } from "@/lib/site";

export const metadata: Metadata = {
  title: "ClipHarvest — Social Media Downloader for Your Own Content",
  description:
    "Paste a TikTok, Instagram, Facebook, Pinterest, Reddit, X or YouTube link to verify it safely, or download a direct MP4/MP3 file link you own. Official integrations only — no scraping, no login.",
  alternates: { canonical: absoluteUrl("/") },
  openGraph: {
    title: "ClipHarvest — Save the clips you have the right to keep",
    description:
      "Rights-first download tools for creators: official previews and metadata, honest guidance, instant direct-file downloads.",
    url: absoluteUrl("/"),
  },
};

const HOME_FAQS = [
  {
    question: "How does ClipHarvest work?",
    answer:
      "Paste a link and confirm you own the content or have permission to save it. ClipHarvest validates the URL, identifies the platform, and — where the platform provides an official oEmbed endpoint — shows the official preview player, title and author so you can verify the post. Direct media file links (MP4, MP3 and similar) you control can be previewed and downloaded immediately in their original quality; for social platform page links, we show the authorised ways to save your content through the platform itself.",
  },
  {
    question: "Why don't you extract files from TikTok or Instagram links like other sites?",
    answer:
      "Those platforms do not provide a public download API for third-party websites, and extracting files by scraping breaks their terms and breaks often. ClipHarvest uses official integrations and honest guidance instead, so the tool keeps working and your accounts stay safe.",
  },
  {
    question: "Is ClipHarvest free?",
    answer:
      "Yes. The tools are free to use and supported by clearly labelled advertising. There are no accounts, no watermarks added by us, and no fake download buttons.",
  },
  {
    question: "Do you store what I download?",
    answer:
      "No. Direct-file downloads go from the file's host straight to your browser. We do not store submitted links or downloaded media.",
  },
];

export default function HomePage() {
  return (
    <>
      <JsonLd
        data={[
          {
            "@context": "https://schema.org",
            "@type": "WebApplication",
            name: "ClipHarvest",
            url: absoluteUrl("/"),
            applicationCategory: "MultimediaApplication",
            operatingSystem: "Any",
            offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
          },
          {
            "@context": "https://schema.org",
            "@type": "FAQPage",
            mainEntity: HOME_FAQS.map((faq) => ({
              "@type": "Question",
              name: faq.question,
              acceptedAnswer: { "@type": "Answer", text: faq.answer },
            })),
          },
        ]}
      />
      <section className="bg-gradient-to-b from-emerald-50 via-white to-slate-50">
        <div className="mx-auto max-w-4xl px-4 pb-14 pt-10 text-center sm:px-6 sm:pt-16">
          <p className="text-sm font-semibold uppercase tracking-widest text-emerald-700">
            For creators who keep their own work
          </p>
          <h1 className="mt-3 text-4xl font-extrabold tracking-tight text-slate-900 sm:text-5xl">
            Save the clips you have the{" "}
            <span className="text-emerald-700">right to keep</span>
          </h1>
          <p className="mx-auto mt-4 max-w-2xl text-base leading-relaxed text-slate-600 sm:text-lg">
            Paste a social media link to preview it through official platform
            integrations, or preview and download a direct video/audio file link you own.
            No login, no scraping, no fake buttons.
          </p>
          <div className="mt-8">
            <DownloaderForm
              platform="auto"
              placeholder="Paste a TikTok, Instagram, YouTube… or direct MP4/MP3 link"
            />
          </div>
          <ul className="mt-6 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-sm text-slate-600" aria-label="Platforms">
            {TOOLS.slice(0, 7).map((tool) => (
              <li key={tool.slug}>
                <Link href={`/${tool.slug}/`} className="flex items-center gap-2 font-medium hover:text-emerald-800">
                  <PlatformIcon platform={tool.platform} className="h-4 w-4 shrink-0" />
                  {tool.shortName}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <AdsterraAd unit="native" />
        <SmartlinkAd />
      </div>

      <section className="mx-auto max-w-6xl px-4 py-12 sm:px-6" aria-labelledby="tools-heading">
        <h2 id="tools-heading" className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
          Download tools by platform
        </h2>
        <p className="mt-2 max-w-3xl text-slate-600">
          Each tool explains exactly what is possible on that platform, what is
          not, and the authorised way to retrieve your own content.
        </p>
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {TOOLS.map((tool) => (
            <ToolCard key={tool.slug} tool={tool} />
          ))}
        </div>
      </section>

      <section className="border-y border-slate-200 bg-white">
        <div className="mx-auto grid max-w-6xl gap-8 px-4 py-12 sm:px-6 md:grid-cols-3">
          {[
            {
              title: "Official integrations only",
              text: "Metadata comes from platforms' own oEmbed endpoints where they provide them. No scrapers, no session cookies, no login walls bypassed.",
            },
            {
              title: "Honest about limits",
              text: "If a platform offers no lawful third-party download route, we say so and show the platform's own save and archive tools instead.",
            },
            {
              title: "Private by design",
              text: "Direct-file downloads travel from host to browser. We do not store your links or media, and there are no accounts to breach.",
            },
          ].map((feature) => (
            <div key={feature.title}>
              <h2 className="text-lg font-semibold text-slate-900">{feature.title}</h2>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">{feature.text}</p>
            </div>
          ))}
        </div>
      </section>

      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <ContentBannerAd />
      </div>

      <section className="mx-auto max-w-6xl px-4 py-12 sm:px-6" aria-labelledby="guides-heading">
        <h2 id="guides-heading" className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
          How-to guides
        </h2>
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {GUIDES.map((guide) => (
            <Link
              key={guide.slug}
              href={`/guides/${guide.slug}/`}
              className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-emerald-300 hover:shadow-md"
            >
              <span className="font-semibold text-slate-900">{guide.h1}</span>
              <span className="mt-1 block text-sm leading-relaxed text-slate-600">{guide.intro}</span>
            </Link>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-4xl px-4 pb-16 sm:px-6" aria-labelledby="faq-heading">
        <h2 id="faq-heading" className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
          Frequently asked questions
        </h2>
        <div className="mt-6">
          <FaqList faqs={HOME_FAQS} />
        </div>
      </section>
    </>
  );
}
