import type { Metadata } from "next";
import Link from "next/link";
import AdsterraAd, { ContentBannerAd } from "@/components/AdsterraAd";
import { Breadcrumbs } from "@/components/ui";
import { GUIDES } from "@/lib/content";
import { absoluteUrl } from "@/lib/site";

export const metadata: Metadata = {
  title: "How to Download Your Own Social Media Videos — Guides | ClipHarvest",
  description:
    "Step-by-step guides for downloading your own TikTok, Instagram, Facebook, YouTube, Reddit and X content through authorised platform tools.",
  alternates: { canonical: absoluteUrl("/guides/") },
};

export default function GuidesIndex() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <Breadcrumbs items={[{ name: "Home", href: "/" }, { name: "Guides" }]} />
      <h1 className="mt-6 text-4xl font-extrabold tracking-tight text-slate-900">
        How-to download guides
      </h1>
      <p className="mt-3 max-w-3xl leading-relaxed text-slate-600">
        Authorised, step-by-step ways to retrieve media you created on each
        platform — including full archive exports most people never find.
      </p>
      <AdsterraAd unit="native" />
      <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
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
      <ContentBannerAd />
    </div>
  );
}
