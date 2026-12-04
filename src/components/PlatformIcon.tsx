import {
  siFacebook,
  siInstagram,
  siPinterest,
  siReddit,
  siTiktok,
  siX,
  siYoutube,
  type SimpleIcon,
} from "simple-icons";

/**
 * Authentic platform brand glyphs (Simple Icons, CC0) rendered as inline SVG.
 * `platform` matches ToolPage.platform in src/lib/content.ts.
 */
const BRAND_ICONS: Record<string, SimpleIcon> = {
  tiktok: siTiktok,
  instagram: siInstagram,
  facebook: siFacebook,
  pinterest: siPinterest,
  reddit: siReddit,
  twitter: siX,
  x: siX,
  youtube: siYoutube,
};

export const SOCIAL_PLATFORMS = [
  "tiktok",
  "instagram",
  "facebook",
  "pinterest",
  "reddit",
  "twitter",
  "youtube",
] as const;

export function platformLabel(platform: string): string {
  return BRAND_ICONS[platform]?.title ?? platform;
}

export default function PlatformIcon({
  platform,
  className = "h-5 w-5",
  title,
}: {
  platform: string;
  className?: string;
  /** Accessible name; omit when adjacent text already names the platform. */
  title?: string;
}) {
  const icon = BRAND_ICONS[platform];
  if (icon) {
    return (
      <svg
        viewBox="0 0 24 24"
        className={className}
        role={title ? "img" : undefined}
        aria-label={title}
        aria-hidden={title ? undefined : true}
        focusable="false"
      >
        {title ? <title>{title}</title> : null}
        <path d={icon.path} fill={`#${icon.hex}`} />
      </svg>
    );
  }
  // Non-brand tools: plain functional glyphs, never fake brand marks.
  if (platform === "audio") {
    return (
      <svg viewBox="0 0 24 24" className={className} aria-hidden="true" focusable="false" fill="none" stroke="#059669" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M9 18V5l12-2v13" />
        <circle cx="6" cy="18" r="3" />
        <circle cx="18" cy="16" r="3" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true" focusable="false" fill="none" stroke="#059669" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 3v12" />
      <path d="m7 11 5 5 5-5" />
      <path d="M4 21h16" />
    </svg>
  );
}
