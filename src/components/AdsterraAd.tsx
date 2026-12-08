"use client";

import { useEffect, useRef } from "react";

/**
 * Adsterra publisher units (exact codes supplied by the site owner).
 *
 * - native:      Native Banner, homepage below the downloader / between sections
 * - leaderboard: Banner 728x90, below the header, desktop only
 * - rectangle:   Banner 300x250, inside guide articles
 *
 * Banner units share the global `atOptions` object, so they are loaded
 * strictly one at a time through a queue — otherwise two units on the
 * same page (header + guide) would overwrite each other's options.
 * Each unit renders once per page; scripts are injected on mount only.
 */

type Unit = "native" | "leaderboard" | "rectangle";

const BANNERS = {
  leaderboard: {
    key: "8fd98c0e6791618a87e2442be97cf6a6",
    width: 728,
    height: 90,
  },
  rectangle: {
    key: "ed23bfc9b2c1c78960596d8b0871c2ec",
    width: 300,
    height: 250,
  },
} as const;

const NATIVE_KEY = "01bb233ede4c016fe0aeba4f5566af72";

declare global {
  interface Window {
    atOptions?: Record<string, unknown>;
  }
}

let bannerQueue: Promise<void> = Promise.resolve();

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

    if (unit === "leaderboard" && !window.matchMedia("(min-width: 768px)").matches) {
      return; // 728x90 is desktop-only; never load it on small screens.
    }
    loaded.current = true;

    if (unit === "native") {
      const script = document.createElement("script");
      script.async = true;
      script.setAttribute("fetchpriority", "high");
      script.setAttribute("data-cfasync", "false");
      script.src = `https://bicea.org/21/${NATIVE_KEY}`;
      container.appendChild(script);
      return;
    }

    void loadBanner(container, BANNERS[unit]);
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
      className={
        unit === "leaderboard"
          ? "mx-auto my-4 hidden w-full max-w-[728px] overflow-hidden md:block"
          : "mx-auto my-6 w-full max-w-[300px] overflow-hidden"
      }
      style={{ minHeight: config.height }}
    />
  );
}
