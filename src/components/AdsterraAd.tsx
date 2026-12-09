"use client";

import { useEffect, useRef } from "react";

/**
 * Adsterra publisher units (exact codes supplied by the site owner).
 *
 * Banners share the global `atOptions` object, so they load strictly one
 * at a time through a queue. Each unit loads once per mount and only when
 * the viewport can actually fit it (desktop sizes never load on mobile).
 */

type Unit =
  | "leaderboard" // 728x90, desktop header
  | "banner468" // 468x60, secondary desktop
  | "rectangle" // 300x250, content / below result
  | "mobile320" // 320x50, mobile header
  | "sidebar300" // 160x300, desktop sidebar
  | "skyscraper" // 160x600, desktop sidebar
  | "native"; // Native Banner, responsive

const BANNERS: Record<
  Exclude<Unit, "native">,
  { key: string; width: number; height: number; media: string; className: string }
> = {
  leaderboard: {
    key: "8fd98c0e6791618a87e2442be97cf6a6",
    width: 728,
    height: 90,
    media: "(min-width: 768px)",
    className: "mx-auto my-4 hidden w-full max-w-[728px] overflow-hidden md:block",
  },
  banner468: {
    key: "064875a5546be7601c5e01fc37c6b4e3",
    width: 468,
    height: 60,
    media: "(min-width: 520px)",
    className: "mx-auto my-6 hidden w-full max-w-[468px] overflow-hidden min-[520px]:block",
  },
  rectangle: {
    key: "ed23bfc9b2c1c78960596d8b0871c2ec",
    width: 300,
    height: 250,
    media: "(min-width: 0px)",
    className: "mx-auto my-6 w-full max-w-[300px] overflow-hidden",
  },
  mobile320: {
    key: "80430ae05a51d350d58a3562e80ba519",
    width: 320,
    height: 50,
    media: "(max-width: 767px)",
    className: "mx-auto my-3 w-full max-w-[320px] overflow-hidden md:hidden",
  },
  sidebar300: {
    key: "b5ca20b3750fff47a67e513776b6701e",
    width: 160,
    height: 300,
    media: "(min-width: 1536px)",
    className: "mx-auto w-[160px] overflow-hidden",
  },
  skyscraper: {
    key: "568e9ceb345feb93d35e73653644b8d2",
    width: 160,
    height: 600,
    media: "(min-width: 1536px)",
    className: "mx-auto w-[160px] overflow-hidden",
  },
};

const NATIVE_KEY = "01bb233ede4c016fe0aeba4f5566af72";
const POPUNDER_SRC =
  "https://afders.org/1/65f50a3effb707db05a13ae52a6ce6ae";
const SOCIAL_BAR_SRC =
  "https://bicea.org/14/eaf3bdcc1c80f4c94ce62a4eb5184ec9";
export const SMARTLINK_URL =
  "https://arwf.org/4/5f62b53265ab1354adaef8325ac3ff7a";

declare global {
  interface Window {
    atOptions?: Record<string, unknown>;
  }
}

let bannerQueue: Promise<void> = Promise.resolve();
let globalAdsLoaded = false;

function loadBanner(
  container: HTMLElement,
  config: (typeof BANNERS)[keyof typeof BANNERS],
): Promise<void> {
  const run = () =>
    new Promise<void>((resolve) => {
      window.atOptions = {
        key: config.key,
        format: "iframe",
        height: config.height,
        width: config.width,
        params: {},
      };
      const script = document.createElement("script");
      script.setAttribute("data-cfasync", "false");
      script.src = `https://bicea.org/22/${config.key}`;
      const done = () => resolve();
      script.addEventListener("load", done, { once: true });
      script.addEventListener("error", done, { once: true });
      window.setTimeout(done, 10_000);
      container.appendChild(script);
    });
  bannerQueue = bannerQueue.then(run, run);
  return bannerQueue;
}

export default function AdsterraAd({ unit }: { unit: Unit }) {
  const ref = useRef<HTMLDivElement>(null);
  const loaded = useRef(false);

  useEffect(() => {
    const container = ref.current;
    if (!container || loaded.current) return;

    if (unit === "native") {
      loaded.current = true;
      const script = document.createElement("script");
      script.async = true;
      script.setAttribute("fetchpriority", "high");
      script.setAttribute("data-cfasync", "false");
      script.src = `https://bicea.org/21/${NATIVE_KEY}`;
      container.appendChild(script);
      return;
    }

    const config = BANNERS[unit];
    if (!window.matchMedia(config.media).matches) return;
    loaded.current = true;
    void loadBanner(container, config);
  }, [unit]);

  if (unit === "native") {
    return (
      <div
        ref={ref}
        aria-label="Advertisement"
        className="mx-auto my-6 w-full max-w-4xl overflow-hidden"
      >
        <div id={`container-${NATIVE_KEY}`} className="min-h-[250px] w-full" />
      </div>
    );
  }

  const config = BANNERS[unit];
  return (
    <div
      ref={ref}
      aria-label="Advertisement"
      className={config.className}
      style={{ minHeight: config.height }}
    />
  );
}


/**
 * Named placements. Banner/native units render in their own containers
 * and never cover app controls; Popunder + Social Bar load once globally
 * via GlobalAds below.
 */

/** Popunder + Social Bar, loaded once globally. */
export function GlobalAds() {
  useEffect(() => {
    if (globalAdsLoaded) return;
    globalAdsLoaded = true;
    for (const src of [POPUNDER_SRC, SOCIAL_BAR_SRC]) {
      const script = document.createElement("script");
      script.setAttribute("data-cfasync", "false");
      script.src = src;
      document.body.appendChild(script);
    }
  }, []);
  return null;
}

/** Responsive banner below the header: 728x90 desktop, 320x50 mobile. */
export function HeaderBannerAd() {
  return (
    <>
      <AdsterraAd unit="leaderboard" />
      <AdsterraAd unit="mobile320" />
    </>
  );
}

/** 468x60 banner above the footer. */
export function FooterBannerAd() {
  return <AdsterraAd unit="banner468" />;
}

/**
 * Left rail (160x600). Fixed outside the centered max-w-6xl content and
 * only rendered on very wide screens (>=1536px), so it can never overlap
 * the downloader, preview, or buttons.
 */
export function LeftSidebarAd() {
  return (
    <aside
      aria-label="Advertisement"
      className="fixed top-24 z-0 hidden w-[160px] 2xl:block"
      style={{ left: "calc(50% - 36rem - 180px)" }}
    >
      <AdsterraAd unit="skyscraper" />
    </aside>
  );
}

/** Right rail (160x300); same non-overlap rules as the left rail. */
export function RightSidebarAd() {
  return (
    <aside
      aria-label="Advertisement"
      className="fixed top-24 z-0 hidden w-[160px] 2xl:block"
      style={{ right: "calc(50% - 36rem - 180px)" }}
    >
      <AdsterraAd unit="sidebar300" />
    </aside>
  );
}

/** In-content 300x250 rectangle (guides, below download options). */
export function ContentBannerAd() {
  return <AdsterraAd unit="rectangle" />;
}

/** Native banner below the downloader on platform/tool pages. */
export function PlatformPageAd() {
  return <AdsterraAd unit="native" />;
}

/** Optional, clearly labelled Smartlink — never a download button. */
export function SmartlinkAd() {
  return (
    <p className="my-6 text-center text-sm text-slate-500">
      Advertisement ·{" "}
      <a
        href={SMARTLINK_URL}
        target="_blank"
        rel="sponsored noopener noreferrer"
        className="font-medium text-emerald-700 underline"
      >
        Sponsored offer
      </a>
    </p>
  );
}
