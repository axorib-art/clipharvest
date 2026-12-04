export const SITE_NAME = "ClipHarvest";
export const SITE_TAGLINE = "Save the clips you have the right to keep";
export const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL ?? "https://clipharvest.workers.dev"
).replace(/\/$/, "");

/** Public contact inbox shown on Contact / DMCA pages. Change in one place. */
export const CONTACT_EMAIL = "ceodigitelme@gmail.com";

export const ADSENSE_CLIENT = process.env.NEXT_PUBLIC_ADSENSE_CLIENT ?? "";

export function absoluteUrl(path: string): string {
  return `${SITE_URL}${path.startsWith("/") ? path : `/${path}`}`;
}
