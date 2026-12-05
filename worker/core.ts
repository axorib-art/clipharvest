import { PROVIDERS, providerForHost, type Provider } from "./providers.ts";

/**
 * ClipHarvest API core — framework-free so it can be unit-tested in Node
 * and run unchanged inside a Cloudflare Worker.
 *
 * Security model:
 * - Only HTTPS URLs, no embedded credentials, no non-standard ports.
 * - Private / loopback / link-local hosts are rejected (SSRF defence).
 * - Outbound requests go only to (a) fixed, official oEmbed endpoints
 *   with the user URL as an encoded query parameter, and (b) a HEAD /
 *   1-byte range probe of a direct media file link, after the same URL
 *   validation, to confirm the file exists before calling it ready.
 *   Redirects are followed manually (max 3) with re-validation of every
 *   hop; response bodies are never read beyond headers.
 * - Direct media file links are returned to the browser, which downloads
 *   from the original host. Nothing is proxied or stored.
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
  thumbnail?: string;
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
  | { state: "verified"; contentType: string; finalUrl: string }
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
        return { state: "verified", contentType, finalUrl: current.toString() };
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
    const metadata: ResolveMetadata = {
      title: cleanText(data.title),
      author: cleanText(data.author_name, 100),
      thumbnail:
        thumbnail && thumbnail.startsWith("https://") ? thumbnail : undefined,
    };
    return metadata.title || metadata.author ? metadata : null;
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

export async function handleApi(
  request: Request,
  fetchImpl: typeof fetch = fetch,
): Promise<Response> {
  const url = new URL(request.url);

  if (url.pathname === "/api/health") {
    if (request.method !== "GET") return json({ error: "Method not allowed." }, 405);
    return json({ ok: true, service: "clipharvest-api", version: "1.0.0" });
  }

  if (url.pathname === "/api/platforms") {
    if (request.method !== "GET") return json({ error: "Method not allowed." }, 405);
    return json({
      platforms: PROVIDERS.map((p) => ({
        id: p.id,
        name: p.name,
        urlValidation: true,
        metadataRetrieval: Boolean(p.oembedEndpoint),
        mediaRetrieval: false,
        directFileDownload: false,
        limitation:
          "No free authorised API lets third-party sites fetch media files from this platform; official saving methods are provided instead.",
      })),
      directMedia: {
        id: "direct",
        name: "Direct media file links",
        urlValidation: true,
        metadataRetrieval: false,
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
  if (direct && !provider) {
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
    const metadata = await fetchOembedMetadata(provider, target, fetchImpl);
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
