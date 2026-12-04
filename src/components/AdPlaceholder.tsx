import { ADSENSE_CLIENT } from "@/lib/site";

/**
 * AdSense-ready slot. Renders a labelled, empty placeholder until a real
 * publisher ID is configured via NEXT_PUBLIC_ADSENSE_CLIENT after approval.
 * Never renders fake ads or fake publisher IDs.
 */
export default function AdPlaceholder({ slot }: { slot: "header" | "content" | "footer" }) {
  const heights = { header: "min-h-[90px]", content: "min-h-[250px]", footer: "min-h-[90px]" } as const;
  if (ADSENSE_CLIENT) {
    return (
      <div className={`mx-auto my-6 w-full max-w-4xl ${heights[slot]}`} aria-label="Advertisement">
        {/* Insert the AdSense unit markup for this slot here after approval,
            using data-ad-client={ADSENSE_CLIENT} and your real slot ID. */}
        <ins
          className="adsbygoogle block"
          style={{ display: "block" }}
          data-ad-client={ADSENSE_CLIENT}
          data-ad-format="auto"
          data-full-width-responsive="true"
        />
      </div>
    );
  }
  return (
    <div
      aria-hidden="true"
      className={`mx-auto my-6 flex w-full max-w-4xl items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-slate-50 text-xs uppercase tracking-widest text-slate-400 ${heights[slot]}`}
    >
      Advertisement
    </div>
  );
}
