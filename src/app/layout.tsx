import type { Metadata } from "next";
import {
  FooterBannerAd,
  GlobalAds,
  HeaderBannerAd,
  LeftSidebarAd,
  RightSidebarAd,
} from "@/components/AdsterraAd";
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
    images: [{ url: "/og.png", width: 1200, height: 630, alt: SITE_NAME }],
  },
  twitter: { card: "summary_large_image", images: ["/og.png"] },
  robots: { index: true, follow: true },
  icons: {
    icon: [
      { url: "/favicon.ico", sizes: "16x16 32x32", type: "image/x-icon" },
      { url: "/favicon-32.png", sizes: "32x32", type: "image/png" },
      { url: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icon-512.webp", sizes: "512x512", type: "image/webp" },
    ],
    apple: [{ url: "/apple-touch-icon.png", sizes: "180x180", type: "image/png" }],
  },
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
          <HeaderBannerAd />
        </div>
        <LeftSidebarAd />
        <RightSidebarAd />
        <main id="main">{children}</main>
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <FooterBannerAd />
        </div>
        <Footer />
        <GlobalAds />
      </body>
    </html>
  );
}
