import type { Metadata } from "next";
import AdPlaceholder from "@/components/AdPlaceholder";
import Footer from "@/components/Footer";
import Header from "@/components/Header";
import { JsonLd } from "@/components/ui";
import { SITE_NAME, SITE_TAGLINE, SITE_URL } from "@/lib/site";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: `${SITE_NAME} — Save the Clips You Have the Right to Keep`,
    template: `%s`,
  },
  description:
    "ClipHarvest helps creators save media they own or are authorised to keep: official platform metadata checks, honest guidance, and instant downloads for direct media file links.",
  openGraph: {
    type: "website",
    siteName: SITE_NAME,
    title: `${SITE_NAME} — ${SITE_TAGLINE}`,
    description:
      "Rights-first download tools for TikTok, Instagram, Facebook, Pinterest, Reddit, X and YouTube creators.",
    url: SITE_URL,
    images: [{ url: "/og.svg", width: 1200, height: 630, alt: SITE_NAME }],
  },
  twitter: { card: "summary_large_image", images: ["/og.svg"] },
  robots: { index: true, follow: true },
  icons: { icon: "/favicon.svg" },
  manifest: "/manifest.webmanifest",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-full focus:bg-emerald-700 focus:px-4 focus:py-2 focus:text-white"
        >
          Skip to content
        </a>
        <JsonLd
          data={{
            "@context": "https://schema.org",
            "@type": "WebSite",
            name: SITE_NAME,
            url: SITE_URL,
            description: SITE_TAGLINE,
          }}
        />
        <Header />
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <AdPlaceholder slot="header" />
        </div>
        <main id="main">{children}</main>
        <Footer />
      </body>
    </html>
  );
}
