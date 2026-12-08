import { PROVIDERS, providerForHost, type Provider } from "./providers.ts";

/**
 * ClipHarvest API core — framework-free so it can be unit-tested in Node
 * and run unchanged inside a Cloudflare Worker.
 *
 * Security model:
 * - Only HTTPS URLs, no embedded credentials, no non-standard ports.
 * - Private / loopback / link-local hosts are rejected (SSRF defence).
 * - Outbound requests go only to (a) fixed, official oEmbed endpoints
 *   with the user URL as an encoded query parameter, (b) redirect
 *   resolution of allowlisted platform short links (pin.it, vm.tiktok.com,
 *   fb.watch, redd.it, t.co), where every hop must stay on that platform's
 *   own hosts and only headers are read, and (c) a HEAD /
 *   1-byte range probe of a direct media file link, after the same URL
 *   validation, to confirm the file exists before calling it ready.
 *   Redirects are followed manually (max 3) with re-validation of every
 *   hop; response bodies are never read beyond headers.
 * - Direct media file links can be previewed in the browser and
 *   downloaded through /api/download, which re-validates the URL and
 *   only streams responses that are actually media (size-capped).
 *   Platform page links are never proxied or scraped; oEmbed metadata
 *   and official embed players are the only platform integration.
 * - Per-IP rate limiting (best-effort per isolate; see README for the
 *   optional Cloudflare rate-limiting rule for production hardening).
 */

export interface ResolveOption {
  label: string;
  url: string;
  kind: "video" | "audio" | "image";
}

export interface ResolveMetadata {
  title?: string;
  author?: string;
  authorUrl?: string;
  thumbnail?: string;
  thumbnailWidth?: number;
  thumbnailHeight?: number;
  /** Official embed player URL extracted from oEmbed HTML (allowlisted). */
  embedUrl?: string;
}

const MAX_URL_LENGTH = 2048;
const MAX_BODY_BYTES = 4096;
const OEMBED_TIMEOUT_MS = 4000;
const RATE_LIMIT_MAX = 30;
const RATE_LIMIT_WINDOW_MS = 60_000;

const MEDIA_TYPES: Record<string, { kind: ResolveOption["kind"]; label: string }> = {
  mp4: { kind: "video", label: "Download MP4 video" },
  webm: { kind: "video", label: "Download WebM video" },
  mov: { kind: "video", label: "Download MOV video" },
  m4v: { kind: "video", label: "Download M4V video" },
  mkv: { kind: "video", label: "Download MKV video" },
  mp3: { kind: "audio", label: "Download MP3 audio" },
  m4a: { kind: "audio", label: "Download M4A audio" },
  aac: { kind: "audio", label: "Download AAC audio" },
  wav: { kind: "audio", label: "Download WAV audio" },
  ogg: { kind: "audio", label: "Download OGG audio" },
  opus: { kind: "audio", label: "Download OPUS audio" },
  flac: { kind: "audio", label: "Download FLAC audio" },
  jpg: { kind: "image", label: "Download JPG image" },
  jpeg: { kind: "image", label: "Download JPEG image" },
  png: { kind: "image", label: "Download PNG image" },
  webp: { kind: "image", label: "Download WebP image" },
  gif: { kind: "image", label: "Download GIF image" },
};

const rateLimitBuckets = new Map<string, number[]>();

export function __resetRateLimit(): void {
  rateLimitBuckets.clear();
}

function isRateLimited(key: string, now: number): boolean {
  const bucket = (rateLimitBuckets.get(key) ?? []).filter(
    (t) => now - t < RATE_LIMIT_WINDOW_MS,
  );
  bucket.push(now);
  rateLimitBuckets.set(key, bucket);
  // Prevent unbounded growth in a long-lived isolate.
  if (rateLimitBuckets.size > 10_000) rateLimitBuckets.clear();
  return bucket.length > RATE_LIMIT_MAX;
}

export function isPrivateHost(hostname: string): boolean {
  const host = hostname.toLowerCase().replace(/^\[|\]$/g, "");
  if (
    host === "localhost" ||
    host.endsWith(".localhost") ||
    host.endsWith(".local") ||
    host.endsWith(".internal") ||
    host === "::1" ||
    host.startsWith("fe80:") ||
    (host.startsWith("fc") && host.includes(":")) ||
    (host.startsWith("fd") && host.includes(":"))
  ) {
    return true;
  }
  const ipv4 = host.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
  if (ipv4) {
    const [a, b] = [Number(ipv4[1]), Number(ipv4[2])];
    if (a === 10 || a === 127 || a === 0) return true;
    if (a === 172 && b >= 16 && b <= 31) return true;
    if (a === 192 && b === 168) return true;
    if (a === 169 && b === 254) return true; // link-local / cloud metadata
    if (a === 100 && b >= 64 && b <= 127) return true; // CGNAT
    return true; // Bare IP hosts are not accepted at all.
  }
  return false;
}

export type Validation =
  | { ok: true; url: URL }
  | { ok: false; status: number; error: string };

export function validateUrl(raw: unknown): Validation {
  if (typeof raw !== "string" || raw.trim().length === 0) {
    return { ok: false, status: 400, error: "Please paste a link first." };
  }
  const value = raw.trim();
  if (value.length > MAX_URL_LENGTH) {
    return { ok: false, status: 400, error: "That link is too long to be a valid media URL." };
  }
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    return { ok: false, status: 400, error: "That does not look like a valid URL. Copy the full link, starting with https://" };
  }
  if (url.protocol !== "https:") {
    return { ok: false, status: 400, error: "Only secure https:// links are accepted." };
  }
  if (url.username || url.password) {
    return { ok: false, status: 400, error: "Links with embedded usernames or passwords are not accepted." };
  }
  if (url.port && url.port !== "443") {
    return { ok: false, status: 400, error: "Links with non-standard ports are not accepted." };
  }
  if (!url.hostname.includes(".")) {
    return { ok: false, status: 400, error: "That hostname does not look like a public website." };
  }
  if (isPrivateHost(url.hostname)) {
    return { ok: false, status: 400, error: "Links to private or local network addresses are not accepted." };
  }
  return { ok: true, url };
}

export function directMediaOption(url: URL): ResolveOption | null {
  const match = url.pathname.toLowerCase().match(/\.([a-z0-9]{2,5})$/);
  if (!match) return null;
  const media = MEDIA_TYPES[match[1]];
  if (!media) return null;
  return { label: media.label, url: url.toString(), kind: media.kind };
}

function cleanText(value: unknown, max = 200): string | undefined {
  if (typeof value !== "string") return undefined;
  const cleaned = value.replace(/\s+/g, " ").trim().slice(0, max);
  return cleaned.length > 0 ? cleaned : undefined;
}


export type DirectVerification =
  | { state: "verified"; contentType: string; finalUrl: string; fileSizeBytes?: number }
  | { state: "missing"; httpStatus: number }
  | { state: "unverified"; reason: string };

const MEDIA_CONTENT_TYPES = /^(video|audio|image)\//;

/**
 * Confirm a direct media file link actually serves media before the API
 * calls it "download ready". HEAD first; a 1-byte range GET when HEAD is
 * refused. Never downloads the file body.
 */
export async function verifyDirectMedia(
  target: URL,
  fetchImpl: typeof fetch,
): Promise<DirectVerification> {
  let current = target;
  for (let hop = 0; hop <= 3; hop++) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), OEMBED_TIMEOUT_MS);
    try {
      let response = await fetchImpl(current.toString(), {
        method: "HEAD",
        redirect: "manual",
        signal: controller.signal,
        headers: { accept: "video/*,audio/*,image/*" },
      });
      if (response.status === 405 || response.status === 501) {
        response = await fetchImpl(current.toString(), {
          method: "GET",
          redirect: "manual",
          signal: controller.signal,
          headers: { accept: "video/*,audio/*,image/*", range: "bytes=0-0" },
        });
      }
      if (response.status >= 300 && response.status < 400) {
        const location = response.headers.get("location");
        if (!location || hop === 3) return { state: "unverified", reason: "redirect" };
        const next = validateUrl(new URL(location, current).toString());
        if (!next.ok) return { state: "unverified", reason: "redirect target rejected" };
        current = next.url;
        continue;
      }
      if (response.status === 404 || response.status === 410) {
        return { state: "missing", httpStatus: response.status };
      }
      if (!response.ok && response.status !== 206) {
        return { state: "unverified", reason: `host answered HTTP ${response.status}` };
      }
      const contentType = (response.headers.get("content-type") ?? "")
        .split(";")[0].trim().toLowerCase();
      if (MEDIA_CONTENT_TYPES.test(contentType) || contentType === "application/octet-stream") {
        let fileSizeBytes: number | undefined;
        const range = response.headers.get("content-range");
        const rangeTotal = range?.match(/\/(\d+)$/)?.[1];
        const length = response.headers.get("content-length");
        if (rangeTotal) fileSizeBytes = Number(rangeTotal);
        else if (length && response.status !== 206) fileSizeBytes = Number(length);
        if (fileSizeBytes !== undefined && (!Number.isFinite(fileSizeBytes) || fileSizeBytes < 0)) {
          fileSizeBytes = undefined;
        }
        return { state: "verified", contentType, finalUrl: current.toString(), fileSizeBytes };
      }
      return { state: "unverified", reason: `host served ${contentType || "no content type"}` };
    } catch {
      return { state: "unverified", reason: "host could not be reached" };
    } finally {
      clearTimeout(timer);
    }
  }
  return { state: "unverified", reason: "too many redirects" };
}

/**
 * Extract the official embed player URL from oEmbed HTML. Only iframe
 * sources on the platform's own embed hosts are accepted — arbitrary
 * HTML from an oEmbed response is never passed to the browser.
 */
export function extractEmbedUrl(html: unknown, providerId: string): string | undefined {
  if (typeof html !== "string") return undefined;
  const match = html.match(/<iframe[^>]+src=["']([^"']+)["']/i);
  if (!match) return undefined;
  let embed: URL;
  try {
    embed = new URL(match[1].replace(/&amp;/g, "&"));
  } catch {
    return undefined;
  }
  if (embed.protocol !== "https:") return undefined;
  const host = embed.hostname.toLowerCase();
  if (providerId === "tiktok" && host === "www.tiktok.com" && embed.pathname.startsWith("/embed/")) {
    return embed.toString();
  }
  if (
    providerId === "youtube" &&
    (host === "www.youtube.com" || host === "www.youtube-nocookie.com") &&
    embed.pathname.startsWith("/embed/")
  ) {
    embed.hostname = "www.youtube-nocookie.com";
    return embed.toString();
  }
  if (
    providerId === "reddit" &&
    (host === "www.redditmedia.com" || host === "redditmedia.com" || host === "www.reddit.com")
  ) {
    return embed.toString();
  }
  return undefined;
}


/**
 * Official embed player URLs constructed from the post URL itself, for
 * platforms whose public oEmbed is unavailable or returns no iframe.
 * These are each platform's documented embed endpoints; playback happens
 * in the platform's own player. No media file is retrieved.
 */
export function officialEmbedUrl(providerId: string, target: URL): string | undefined {
  const path = target.pathname;
  if (providerId === "instagram") {
    const m = path.match(/^\/(?:[A-Za-z0-9._]+\/)?(p|reel|reels|tv)\/([A-Za-z0-9_-]+)/);
    if (m) return `https://www.instagram.com/${m[1] === "reels" ? "reel" : m[1]}/${m[2]}/embed/`;
  }
  if (providerId === "facebook") {
    if (/\/(videos|watch|reel|share)\b/.test(path) || target.hostname === "fb.watch") {
      return `https://www.facebook.com/plugins/video.php?href=${encodeURIComponent(target.toString())}&show_text=false`;
    }
  }
  if (providerId === "pinterest") {
    const m = path.match(/^\/pin\/(\d+)/);
    if (m) return `https://assets.pinterest.com/ext/embed.html?id=${m[1]}`;
  }
  if (providerId === "x") {
    const m = path.match(/\/status\/(\d+)/);
    if (m) return `https://platform.twitter.com/embed/Tweet.html?id=${m[1]}`;
  }
  if (providerId === "youtube") {
    const id = target.hostname === "youtu.be"
      ? path.slice(1).split("/")[0]
      : target.searchParams.get("v") ?? path.match(/^\/(shorts|embed|live)\/([A-Za-z0-9_-]+)/)?.[2];
    if (id && /^[A-Za-z0-9_-]{6,}$/.test(id)) return `https://www.youtube-nocookie.com/embed/${id}`;
  }
  if (providerId === "tiktok") {
    const m = path.match(/\/(?:video|photo)\/(\d+)/);
    if (m) return `https://www.tiktok.com/embed/v2/${m[1]}`;
  }
  if (providerId === "reddit") {
    const m = path.match(/^\/r\/([A-Za-z0-9_]+)\/comments\/([A-Za-z0-9]+)/);
    if (m) return `https://embed.reddit.com/r/${m[1]}/comments/${m[2]}/?embed=true`;
  }
  return undefined;
}

const SHORT_LINK_HOSTS: Record<string, string> = {
  "pin.it": "pinterest",
  "vm.tiktok.com": "tiktok",
  "vt.tiktok.com": "tiktok",
  "fb.watch": "facebook",
  "redd.it": "reddit",
  "t.co": "x",
};

/** Strip tracking/invite parameters from a resolved platform URL. */
function canonicalPlatformUrl(providerId: string, url: URL): URL {
  const clean = new URL(url.toString());
  clean.hash = "";
  if (providerId === "pinterest") {
    const m = clean.pathname.match(/^\/pin\/(\d+)/);
    if (m) return new URL(`https://www.pinterest.com/pin/${m[1]}/`);
  }
  const keep = providerId === "facebook" ? ["v"] : providerId === "youtube" ? ["v"] : [];
  for (const key of [...clean.searchParams.keys()]) {
    if (!keep.includes(key)) clean.searchParams.delete(key);
  }
  return clean;
}

/**
 * Resolve an allowlisted platform short link (e.g. pin.it) to its final
 * platform URL by following redirects manually. Every hop must stay on
 * the same platform's own hosts; response bodies are never read. This
 * only recovers the post ID needed for the official embed preview — no
 * page HTML is scraped and no media file is retrieved.
 */
export async function resolveShortLink(
  target: URL,
  fetchImpl: typeof fetch,
): Promise<URL | null> {
  const providerId = SHORT_LINK_HOSTS[target.hostname.toLowerCase()];
  if (!providerId) return null;
  let current = target;
  for (let hop = 0; hop <= 4; hop++) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), OEMBED_TIMEOUT_MS);
    try {
      let response = await fetchImpl(current.toString(), {
        method: "HEAD",
        redirect: "manual",
        signal: controller.signal,
      });
      if (response.status === 405 || response.status === 501) {
        response = await fetchImpl(current.toString(), {
          method: "GET",
          redirect: "manual",
          signal: controller.signal,
        });
        await response.body?.cancel().catch(() => {});
      }
      if (response.status >= 300 && response.status < 400) {
        const location = response.headers.get("location");
        if (!location || hop === 4) return null;
        const next = validateUrl(new URL(location, current).toString());
        if (!next.ok) return null;
        if (providerForHost(next.url.hostname)?.id !== providerId) return null;
        current = next.url;
        // Stop as soon as the redirect chain reaches the post itself;
        // the platform page is never fetched.
        if (officialEmbedUrl(providerId, current) || /\/comments\//.test(current.pathname)) {
          return canonicalPlatformUrl(providerId, current);
        }
        continue;
      }
      if (current.toString() === target.toString()) return null;
      return canonicalPlatformUrl(providerId, current);
    } catch {
      return null;
    } finally {
      clearTimeout(timer);
    }
  }
  return null;
}

async function fetchOembedMetadata(
  provider: Provider,
  target: URL,
  fetchImpl: typeof fetch,
): Promise<ResolveMetadata | null> {
  if (!provider.oembedEndpoint) return null;
  const endpoint = `${provider.oembedEndpoint}?url=${encodeURIComponent(target.toString())}&format=json`;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), OEMBED_TIMEOUT_MS);
  try {
    const response = await fetchImpl(endpoint, {
      method: "GET",
      redirect: "manual",
      signal: controller.signal,
      headers: { accept: "application/json" },
    });
    if (!response.ok) return null;
    const data = (await response.json().catch(() => null)) as Record<string, unknown> | null;
    if (!data) return null;
    const thumbnail = cleanText(data.thumbnail_url, 500);
    const authorUrl = cleanText(data.author_url, 500);
    const metadata: ResolveMetadata = {
      title: cleanText(data.title),
      author: cleanText(data.author_name, 100),
      authorUrl:
        authorUrl && authorUrl.startsWith("https://") ? authorUrl : undefined,
      thumbnail:
        thumbnail && thumbnail.startsWith("https://") ? thumbnail : undefined,
      thumbnailWidth:
        typeof data.thumbnail_width === "number" ? data.thumbnail_width : undefined,
      thumbnailHeight:
        typeof data.thumbnail_height === "number" ? data.thumbnail_height : undefined,
      embedUrl: extractEmbedUrl(data.html, provider.id),
    };
    return metadata.title || metadata.author || metadata.embedUrl ? metadata : null;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

function stages(partial: {
  metadataRetrieved: boolean;
  mediaRetrievalAvailable: boolean;
  downloadReady: boolean;
}) {
  return {
    urlRecognized: true,
    platformDetected: true,
    ...partial,
  };
}

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "cache-control": "no-store",
      "x-content-type-options": "nosniff",
      "referrer-policy": "no-referrer",
    },
  });
}

const MAX_DOWNLOAD_BYTES = 512 * 1024 * 1024; // free-tier friendly proxy cap

function clientKey(request: Request): string {
  return (
    request.headers.get("cf-connecting-ip") ??
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ??
    "unknown"
  );
}

function sameOrigin(request: Request, url: URL): Response | null {
  const origin = request.headers.get("origin");
  if (!origin) return null;
  try {
    if (new URL(origin).host !== url.host) {
      return json({ error: "Cross-origin requests are not accepted." }, 403);
    }
  } catch {
    return json({ error: "Invalid origin." }, 403);
  }
  return null;
}

async function readAnalyzePayload(
  request: Request,
  url: URL,
): Promise<{ target: URL } | { error: Response }> {
  const originError = sameOrigin(request, url);
  if (originError) return { error: originError };
  if (isRateLimited(clientKey(request), Date.now())) {
    return {
      error: json(
        { error: "Too many checks in a short time. Please wait a minute and try again." },
        429,
      ),
    };
  }
  const contentType = request.headers.get("content-type") ?? "";
  if (!contentType.includes("application/json")) {
    return { error: json({ error: "Expected a JSON request." }, 415) };
  }
  const rawBody = await request.text();
  if (rawBody.length > MAX_BODY_BYTES) {
    return { error: json({ error: "Request body too large." }, 413) };
  }
  let payload: { url?: unknown; rightsConfirmed?: unknown };
  try {
    payload = JSON.parse(rawBody) as typeof payload;
  } catch {
    return { error: json({ error: "Invalid JSON." }, 400) };
  }
  if (payload.rightsConfirmed !== true) {
    return {
      error: json(
        { error: "Please confirm you own this content or have permission to download it." },
        400,
      ),
    };
  }
  const validation = validateUrl(payload.url);
  if (!validation.ok) {
    return { error: json({ error: validation.error }, validation.status) };
  }
  return { target: validation.url };
}

function fileNameFor(url: URL, fallbackExt: string): string {
  const base = decodeURIComponent(url.pathname.split("/").pop() ?? "")
    .replace(/[^A-Za-z0-9._-]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 120);
  return base && base.includes(".") ? base : `clipharvest-download.${fallbackExt}`;
}

/**
 * POST /api/analyze — detect the platform, retrieve whatever the
 * authorised integration actually provides (official oEmbed metadata +
 * embed player, or a probed direct media file), and return the real
 * preview + download formats. Formats are only listed when a real file
 * was confirmed; platform page links never produce fake formats.
 */
async function handleAnalyze(request: Request, fetchImpl: typeof fetch): Promise<Response> {
  const url = new URL(request.url);
  const parsed = await readAnalyzePayload(request, url);
  if ("error" in parsed) return parsed.error;
  const target = parsed.target;
  const provider = providerForHost(target.hostname);
  const direct = directMediaOption(target);

  if (direct) {
    const ext = target.pathname.toLowerCase().match(/\.([a-z0-9]{2,5})$/)?.[1] ?? "mp4";
    const verification = await verifyDirectMedia(target, fetchImpl);
    if (verification.state === "missing") {
      return json({
        status: "download_unavailable",
        statusLabel: "Download unavailable",
        platform: { id: "direct", name: "Direct media file" },
        stages: stages({ metadataRetrieved: false, mediaRetrievalAvailable: true, downloadReady: false }),
        preview: null,
        formats: [],
        message: `URL format recognized, but the host answered HTTP ${verification.httpStatus} — no file exists at that link. Check the link and try again.`,
        officialSteps: [],
      });
    }
    const finalUrl = verification.state === "verified" ? verification.finalUrl : target.toString();
    const verified = verification.state === "verified";
    return json({
      status: verified ? "download_ready" : "download_option_unverified",
      statusLabel: verified ? "Download ready" : "Download option available (not verified)",
      platform: { id: "direct", name: "Direct media file" },
      stages: stages({ metadataRetrieved: false, mediaRetrievalAvailable: true, downloadReady: verified }),
      preview: {
        type: direct.kind,
        src: finalUrl,
        title: fileNameFor(new URL(finalUrl), ext),
      },
      formats: [
        {
          id: "original",
          kind: direct.kind,
          container: ext.toUpperCase(),
          qualityLabel: "Original quality — the only format this host provides",
          contentType: verified ? verification.contentType : undefined,
          fileSizeBytes: verified ? verification.fileSizeBytes : undefined,
          downloadUrl: `/api/download?url=${encodeURIComponent(finalUrl)}`,
          directUrl: finalUrl,
        },
      ],
      message: verified
        ? `Download ready — the host confirmed a ${verification.contentType} file. Preview it below, then download the original file.`
        : `URL format recognized as a direct media file, but ClipHarvest could not confirm the file (${verification.reason}). The download goes to the host — if the file exists and you have permission, your browser will save it.`,
      officialSteps: [],
    });
  }

  if (provider) {
    const resolved = await resolveShortLink(target, fetchImpl);
    const effective = resolved ?? target;
    const oembed = await fetchOembedMetadata(provider, effective, fetchImpl);
    const embedUrl = oembed?.embedUrl ?? officialEmbedUrl(provider.id, effective);
    const metadata: ResolveMetadata | null =
      oembed || embedUrl ? { ...(oembed ?? {}), embedUrl } : null;
    return json({
      status: "download_unavailable",
      statusLabel: "Download unavailable — API integration required",
      platform: { id: provider.id, name: provider.name },
      resolvedUrl: resolved?.toString(),
      stages: stages({
        metadataRetrieved: Boolean(metadata),
        mediaRetrievalAvailable: false,
        downloadReady: false,
      }),
      preview: metadata
        ? {
            type: metadata.embedUrl ? "embed" : metadata.thumbnail ? "thumbnail" : null,
            embedUrl: metadata.embedUrl,
            thumbnail: metadata.thumbnail,
            thumbnailWidth: metadata.thumbnailWidth,
            thumbnailHeight: metadata.thumbnailHeight,
            title: metadata.title,
            author: metadata.author,
            authorUrl: metadata.authorUrl,
          }
        : null,
      formats: [],
      message: provider.unsupportedMessage,
      requiredIntegration: provider.requiredIntegration,
      officialSteps: provider.officialSteps,
    });
  }

  return json(
    {
      status: "unsupported_url",
      statusLabel: "Unsupported URL",
      error:
        "Unsupported URL: that link is not a supported platform page or a direct media file link (ending in .mp4, .mp3, etc.). Check the link and try again.",
    },
    422,
  );
}

/**
 * GET /api/download?url=<direct media file>
 * Streams a confirmed direct media file back as an attachment.
 * The URL is re-validated and the upstream response must actually be
 * media; redirects are followed manually with re-validation, private
 * hosts are blocked, and oversized files are refused (download those
 * directly from the host instead). Platform page links are never
 * proxied — only direct media files the user supplied.
 */
async function handleDownload(request: Request, fetchImpl: typeof fetch): Promise<Response> {
  const url = new URL(request.url);
  const referer = request.headers.get("referer");
  if (referer) {
    try {
      if (new URL(referer).host !== url.host) {
        return json({ error: "Cross-origin downloads are not accepted." }, 403);
      }
    } catch {
      return json({ error: "Invalid referer." }, 403);
    }
  }
  if (isRateLimited(`dl:${clientKey(request)}`, Date.now())) {
    return json({ error: "Too many downloads in a short time. Please wait a minute." }, 429);
  }
  const validation = validateUrl(url.searchParams.get("url"));
  if (!validation.ok) return json({ error: validation.error }, validation.status);
  let current = validation.url;
  if (!directMediaOption(current)) {
    return json(
      { error: "Only direct media file links can be downloaded through ClipHarvest." },
      422,
    );
  }
  const range = request.headers.get("range");
  for (let hop = 0; hop <= 3; hop++) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 15_000);
    let response: Response;
    try {
      response = await fetchImpl(current.toString(), {
        method: "GET",
        redirect: "manual",
        signal: controller.signal,
        headers: {
          accept: "video/*,audio/*,image/*",
          ...(range ? { range } : {}),
        },
      });
    } catch {
      clearTimeout(timer);
      return json({ error: "The file host could not be reached." }, 502);
    }
    clearTimeout(timer);
    if (response.status >= 300 && response.status < 400) {
      const location = response.headers.get("location");
      if (!location || hop === 3) return json({ error: "Too many redirects." }, 502);
      const next = validateUrl(new URL(location, current).toString());
      if (!next.ok || !directMediaOption(next.url)) {
        return json({ error: "Redirect target rejected." }, 502);
      }
      current = next.url;
      continue;
    }
    if (response.status === 404 || response.status === 410) {
      return json({ error: "No file exists at that link." }, 404);
    }
    if (!response.ok && response.status !== 206) {
      return json({ error: `The file host answered HTTP ${response.status}.` }, 502);
    }
    const contentType = (response.headers.get("content-type") ?? "")
      .split(";")[0].trim().toLowerCase();
    if (!MEDIA_CONTENT_TYPES.test(contentType) && contentType !== "application/octet-stream") {
      return json(
        { error: "That link does not serve a media file, so it cannot be downloaded." },
        422,
      );
    }
    const length = Number(response.headers.get("content-length") ?? "");
    if (Number.isFinite(length) && length > MAX_DOWNLOAD_BYTES && !range) {
      return json(
        {
          error:
            "That file is larger than ClipHarvest can proxy on the free tier. Use the direct host link instead.",
        },
        413,
      );
    }
    const ext = current.pathname.toLowerCase().match(/\.([a-z0-9]{2,5})$/)?.[1] ?? "mp4";
    const headers = new Headers({
      "content-type": contentType || "application/octet-stream",
      "content-disposition": `attachment; filename="${fileNameFor(current, ext)}"`,
      "cache-control": "no-store",
      "x-content-type-options": "nosniff",
      "accept-ranges": "bytes",
    });
    const contentLength = response.headers.get("content-length");
    if (contentLength) headers.set("content-length", contentLength);
    const contentRange = response.headers.get("content-range");
    if (contentRange) headers.set("content-range", contentRange);
    return new Response(response.body, { status: response.status, headers });
  }
  return json({ error: "Too many redirects." }, 502);
}

export async function handleApi(
  request: Request,
  fetchImpl: typeof fetch = fetch,
): Promise<Response> {
  const url = new URL(request.url);

  if (url.pathname === "/api/health") {
    if (request.method !== "GET") return json({ error: "Method not allowed." }, 405);
    return json({ ok: true, service: "clipharvest-api", version: "2.0.0" });
  }

  if (url.pathname === "/api/platforms") {
    if (request.method !== "GET") return json({ error: "Method not allowed." }, 405);
    return json({
      platforms: PROVIDERS.map((p) => ({
        id: p.id,
        name: p.name,
        urlValidation: true,
        metadataRetrieval: Boolean(p.oembedEndpoint),
        preview: Boolean(p.oembedEndpoint),
        playback: p.embedPlayback,
        mediaRetrieval: false,
        directFileDownload: false,
        limitation:
          "No free authorised API lets third-party sites fetch media files from this platform; official saving methods are provided instead.",
        requiredIntegration: p.requiredIntegration,
      })),
      directMedia: {
        id: "direct",
        name: "Direct media file links",
        urlValidation: true,
        metadataRetrieval: false,
        preview: true,
        playback: true,
        mediaRetrieval: true,
        directFileDownload: true,
      },
      upload: {
        id: "upload",
        name: "Your own uploaded file",
        mediaRetrieval: true,
        directFileDownload: true,
        note: "Processed entirely in the browser; nothing is uploaded to a server.",
      },
    });
  }

  if (url.pathname === "/api/analyze") {
    if (request.method !== "POST") {
      return json({ error: "Method not allowed. Use POST." }, 405);
    }
    return handleAnalyze(request, fetchImpl);
  }

  if (url.pathname === "/api/download") {
    if (request.method !== "GET") {
      return json({ error: "Method not allowed. Use GET." }, 405);
    }
    return handleDownload(request, fetchImpl);
  }

  if (url.pathname !== "/api/resolve") {
    return json({ error: "Not found." }, 404);
  }
  if (request.method !== "POST") {
    return json({ error: "Method not allowed. Use POST." }, 405);
  }

  // Same-origin only: reject cross-site POSTs that carry an Origin header.
  const origin = request.headers.get("origin");
  if (origin) {
    try {
      if (new URL(origin).host !== url.host) {
        return json({ error: "Cross-origin requests are not accepted." }, 403);
      }
    } catch {
      return json({ error: "Invalid origin." }, 403);
    }
  }

  const clientKey =
    request.headers.get("cf-connecting-ip") ??
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ??
    "unknown";
  if (isRateLimited(clientKey, Date.now())) {
    return json(
      { error: "Too many checks in a short time. Please wait a minute and try again." },
      429,
    );
  }

  const contentType = request.headers.get("content-type") ?? "";
  if (!contentType.includes("application/json")) {
    return json({ error: "Expected a JSON request." }, 415);
  }
  const rawBody = await request.text();
  if (rawBody.length > MAX_BODY_BYTES) {
    return json({ error: "Request body too large." }, 413);
  }
  let payload: { url?: unknown; rightsConfirmed?: unknown };
  try {
    payload = JSON.parse(rawBody) as typeof payload;
  } catch {
    return json({ error: "Invalid JSON." }, 400);
  }
  if (payload.rightsConfirmed !== true) {
    return json(
      { error: "Please confirm you own this content or have permission to download it." },
      400,
    );
  }

  const validation = validateUrl(payload.url);
  if (!validation.ok) {
    return json({ error: validation.error }, validation.status);
  }
  const target = validation.url;
  const provider = providerForHost(target.hostname);
  const direct = directMediaOption(target);

  // A direct media file link the user controls: probe it first so the
  // status we report is truthful, then hand it back for a browser-direct
  // download. The file itself is never proxied or stored.
  if (direct) {
    const verification = await verifyDirectMedia(target, fetchImpl);
    if (verification.state === "missing") {
      return json({
        status: "download_unavailable",
        statusLabel: "Download unavailable",
        platform: "direct",
        stages: stages({ metadataRetrieved: false, mediaRetrievalAvailable: true, downloadReady: false }),
        message: `URL format recognized, but the host answered HTTP ${verification.httpStatus} — no file exists at that link. Check the link and try again.`,
        options: [],
        metadata: null,
        officialSteps: [],
      });
    }
    if (verification.state === "verified") {
      return json({
        status: "download_ready",
        statusLabel: "Download ready",
        platform: "direct",
        stages: stages({ metadataRetrieved: false, mediaRetrievalAvailable: true, downloadReady: true }),
        message: `Download ready — the host confirmed a ${verification.contentType} file. Your download will come straight from the file's host; ClipHarvest does not proxy or store it.`,
        options: [{ ...direct, url: verification.finalUrl }],
        metadata: null,
        officialSteps: [],
      });
    }
    return json({
      status: "download_option_unverified",
      statusLabel: "Download option available (not verified)",
      platform: "direct",
      stages: stages({ metadataRetrieved: false, mediaRetrievalAvailable: true, downloadReady: false }),
      message: `URL format recognized as a direct media file, but ClipHarvest could not confirm the file (${verification.reason}). The download button below goes straight to the host — if the file exists and you have permission, your browser will save it.`,
      options: [direct],
      metadata: null,
      officialSteps: [],
    });
  }

  if (provider) {
    const resolved = await resolveShortLink(target, fetchImpl);
    const effective = resolved ?? target;
    const oembed = await fetchOembedMetadata(provider, effective, fetchImpl);
    const embedUrl = oembed?.embedUrl ?? officialEmbedUrl(provider.id, effective);
    const metadata: ResolveMetadata | null =
      oembed || embedUrl ? { ...(oembed ?? {}), embedUrl } : null;
    return json({
      status: "download_unavailable",
      statusLabel: "Download unavailable — API integration required",
      platform: provider.id,
      stages: stages({
        metadataRetrieved: Boolean(metadata),
        mediaRetrievalAvailable: false,
        downloadReady: false,
      }),
      message: provider.unsupportedMessage,
      resolvedUrl: resolved?.toString(),
      options: [],
      metadata,
      officialSteps: provider.officialSteps,
    });
  }

  return json(
    {
      status: "unsupported_url",
      statusLabel: "Unsupported URL",
      error:
        "Unsupported URL: that link is not a supported platform page or a direct media file link (ending in .mp4, .mp3, etc.). Check the link and try again.",
    },
    422,
  );
}
