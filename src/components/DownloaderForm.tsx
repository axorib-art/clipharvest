"use client";

import { useId, useRef, useState } from "react";
import { ContentBannerAd } from "@/components/AdsterraAd";

type Format = {
  id: string;
  kind: "video" | "audio" | "image";
  container: string;
  contentType?: string;
  fileSizeBytes?: number;
  downloadUrl: string;
  directUrl: string;
};

type Preview = {
  type: "video" | "audio" | "image" | "embed" | "thumbnail" | null;
  src?: string;
  embedUrl?: string;
  thumbnail?: string;
  title?: string;
  author?: string;
  authorUrl?: string;
} | null;

type AnalyzeResult = {
  platform: { id: string; name: string };
  preview: Preview;
  formats: Format[];
};

type State =
  | { kind: "idle" }
  | { kind: "analyzing" }
  | { kind: "error"; message: string }
  | { kind: "done"; result: AnalyzeResult };

type DownloadState =
  | { kind: "idle" }
  | { kind: "downloading"; formatId: string; percent: number | null }
  | { kind: "done"; formatId: string }
  | { kind: "error"; formatId: string };

function formatSize(bytes?: number): string | null {
  if (!bytes || !Number.isFinite(bytes) || bytes <= 0) return null;
  if (bytes < 1024) return `${bytes} B`;
  const units = ["KB", "MB", "GB"];
  let value = bytes / 1024;
  let unit = units[0];
  for (let i = 1; i < units.length && value >= 1024; i++) {
    value /= 1024;
    unit = units[i];
  }
  return `${value >= 100 ? Math.round(value) : value.toFixed(1)} ${unit}`;
}

function formatDuration(seconds: number): string | null {
  if (!Number.isFinite(seconds) || seconds <= 0) return null;
  const total = Math.round(seconds);
  const m = Math.floor(total / 60);
  const sec = total % 60;
  return `${m}:${String(sec).padStart(2, "0")}`;
}

const EMBED_CLASS: Record<string, string> = {
  tiktok: "mx-auto aspect-[9/16] w-full max-w-[340px]",
  instagram: "mx-auto aspect-[4/5] w-full max-w-[400px]",
  pinterest: "mx-auto aspect-[2/3] w-full max-w-[360px]",
  x: "mx-auto h-[520px] w-full max-w-xl",
  reddit: "mx-auto h-[480px] w-full max-w-2xl",
};

export default function DownloaderForm({
  placeholder,
  platform,
}: {
  placeholder: string;
  platform: string;
}) {
  const [url, setUrl] = useState("");
  const [rights, setRights] = useState(false);
  const [state, setState] = useState<State>({ kind: "idle" });
  const [download, setDownload] = useState<DownloadState>({ kind: "idle" });
  const [previewError, setPreviewError] = useState(false);
  const [mediaMeta, setMediaMeta] = useState<{ duration?: string; resolution?: string }>({});
  const inputRef = useRef<HTMLInputElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const statusId = useId();

  async function pasteFromClipboard() {
    try {
      const text = await navigator.clipboard.readText();
      if (text) setUrl(text.trim());
      inputRef.current?.focus();
    } catch {
      inputRef.current?.focus();
    }
  }

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (!url.trim()) {
      setState({ kind: "error", message: "Paste a video link first." });
      return;
    }
    if (!rights) {
      setState({
        kind: "error",
        message: "Please confirm you own this content or have permission to download it.",
      });
      return;
    }
    setState({ kind: "analyzing" });
    setDownload({ kind: "idle" });
    setPreviewError(false);
    setMediaMeta({});
    try {
      const response = await fetch("/api/analyze", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ url: url.trim(), rightsConfirmed: true, platform }),
      });
      const data = (await response.json().catch(() => null)) as
        | (AnalyzeResult & { error?: string })
        | null;
      if (!response.ok || !data) {
        setState({ kind: "error", message: "No media found for this link. Check it and try again." });
        return;
      }
      setState({ kind: "done", result: data });
    } catch {
      setState({ kind: "error", message: "Something went wrong. Please try again." });
    }
  }

  async function startDownload(format: Format) {
    setDownload({ kind: "downloading", formatId: format.id, percent: null });
    try {
      const response = await fetch(format.downloadUrl);
      if (!response.ok || !response.body) throw new Error("download failed");
      const total =
        Number(response.headers.get("content-length") ?? "") || format.fileSizeBytes;
      const reader = response.body.getReader();
      const chunks: BlobPart[] = [];
      let received = 0;
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        chunks.push(value as BlobPart);
        received += value.byteLength;
        setDownload({
          kind: "downloading",
          formatId: format.id,
          percent: total ? Math.min(100, Math.round((received / total) * 100)) : null,
        });
      }
      const blob = new Blob(chunks, {
        type: response.headers.get("content-type") ?? format.contentType ?? "application/octet-stream",
      });
      const disposition = response.headers.get("content-disposition") ?? "";
      const name =
        disposition.match(/filename="([^"]+)"/)?.[1] ??
        `clipharvest-download.${format.container.toLowerCase()}`;
      const objectUrl = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = objectUrl;
      anchor.download = name;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      setTimeout(() => URL.revokeObjectURL(objectUrl), 10_000);
      setDownload({ kind: "done", formatId: format.id });
    } catch {
      setDownload({ kind: "error", formatId: format.id });
    }
  }

  const result = state.kind === "done" ? state.result : null;
  const preview = result?.preview ?? null;
  const format = result?.formats[0] ?? null;
  const hasMedia = Boolean(
    (preview?.type === "embed" && preview.embedUrl) ||
      ((preview?.type === "video" || preview?.type === "audio" || preview?.type === "image") &&
        preview.src) ||
      (preview?.type === "thumbnail" && preview.thumbnail),
  );

  function downloadLabel(f: Format): string {
    if (download.kind === "downloading" && download.formatId === f.id) {
      return download.percent !== null
        ? `Downloading… ${download.percent}%`
        : "Downloading…";
    }
    if (download.kind === "done" && download.formatId === f.id) return "Downloaded ✓";
    return f.kind === "image"
      ? "⬇ Download Image"
      : f.kind === "audio"
        ? "⬇ Download Audio"
        : "⬇ Download";
  }
  const errorFormat =
    download.kind === "error"
      ? (result?.formats.find((f) => f.id === download.formatId) ?? null)
      : null;

  return (
    <div className="w-full">
      <form
        onSubmit={onSubmit}
        className="rounded-3xl border border-slate-200 bg-white p-3 shadow-xl shadow-emerald-900/5 sm:p-4"
      >
        <label htmlFor="media-url" className="sr-only">
          Paste your media link
        </label>
        <div className="flex flex-col gap-3 sm:flex-row">
          <div className="relative flex-1">
            <input
              ref={inputRef}
              id="media-url"
              type="url"
              inputMode="url"
              autoComplete="off"
              spellCheck={false}
              required
              maxLength={2048}
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder={placeholder}
              aria-describedby={statusId}
              className="w-full rounded-2xl border border-slate-300 bg-slate-50 px-4 py-3.5 pr-20 text-base text-slate-900 placeholder:text-slate-400 focus:border-emerald-600 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-600/30"
            />
            <button
              type="button"
              onClick={pasteFromClipboard}
              className="absolute right-2 top-1/2 -translate-y-1/2 rounded-xl bg-slate-200 px-3 py-1.5 text-sm font-medium text-slate-700 transition hover:bg-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-600"
            >
              Paste
            </button>
          </div>
          <button
            type="submit"
            disabled={state.kind === "analyzing"}
            className="rounded-2xl bg-emerald-600 px-7 py-3.5 text-base font-semibold text-white shadow-sm transition hover:bg-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:ring-offset-2 disabled:cursor-wait disabled:opacity-60"
          >
            {state.kind === "analyzing" ? "Analyzing…" : "Analyze Video"}
          </button>
        </div>
        <label className="mt-3 flex cursor-pointer items-start gap-2.5 px-1 text-sm text-slate-600">
          <input
            type="checkbox"
            checked={rights}
            onChange={(e) => setRights(e.target.checked)}
            className="mt-0.5 h-4 w-4 shrink-0 accent-emerald-600"
          />
          <span>
            I own this content or have permission to download it, and I agree to the{" "}
            <a href="/terms-of-service/" className="font-medium text-emerald-700 underline">
              Terms of Service
            </a>
            .
          </span>
        </label>
      </form>

      <div id={statusId} aria-live="polite" className="mt-4">
        {state.kind === "analyzing" && (
          <div className="flex items-center justify-center gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-4 text-sm text-slate-600">
            <svg className="h-5 w-5 animate-spin text-emerald-600" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" className="opacity-25" />
              <path d="M22 12a10 10 0 0 0-10-10v3a7 7 0 0 1 7 7h3z" fill="currentColor" />
            </svg>
            <span>Analyzing…</span>
          </div>
        )}
        {state.kind === "error" && (
          <p
            role="alert"
            className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-center text-sm text-red-800"
          >
            {state.message}
          </p>
        )}
        {result && (
          <>
          <div className="overflow-hidden rounded-3xl bg-gradient-to-br from-[#0F172A] to-[#1E293B] p-4 text-white shadow-xl sm:p-6">
            <div className="grid gap-6 md:grid-cols-2 md:items-start">
              <div>
                {previewError || !hasMedia ? (
                  <div className="flex aspect-video w-full flex-col items-center justify-center rounded-2xl bg-white/5 px-4 text-center ring-1 ring-white/10">
                    <p className="font-semibold">{result.platform.name}</p>
                    <p className="mt-1 text-sm text-slate-300">
                      {hasMedia
                        ? "Preview unavailable for this link."
                        : "No downloadable media found for this link."}
                    </p>
                  </div>
                ) : (
                  <>
                    {preview?.type === "embed" && preview.embedUrl && (
                      <div className="overflow-hidden rounded-2xl bg-black/40">
                        <iframe
                          src={preview.embedUrl}
                          title={`${result.platform.name} video`}
                          loading="lazy"
                          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                          allowFullScreen
                          referrerPolicy="strict-origin-when-cross-origin"
                          className={`block border-0 ${
                            EMBED_CLASS[result.platform.id] ?? "mx-auto aspect-video w-full"
                          }`}
                        />
                      </div>
                    )}
                    {preview?.type === "video" && preview.src && (
                      <video
                        ref={videoRef}
                        src={preview.src}
                        poster={preview.thumbnail}
                        controls
                        playsInline
                        preload="metadata"
                        onError={() => setPreviewError(true)}
                        onLoadedMetadata={(e) => {
                          const v = e.currentTarget;
                          setMediaMeta({
                            duration: formatDuration(v.duration) ?? undefined,
                            resolution:
                              v.videoWidth && v.videoHeight
                                ? `${v.videoWidth}×${v.videoHeight}`
                                : undefined,
                          });
                        }}
                        className="max-h-[70vh] w-full rounded-2xl bg-black"
                      />
                    )}
                    {preview?.type === "audio" && preview.src && (
                      <div className="rounded-2xl bg-white/5 p-4 ring-1 ring-white/10">
                        <audio
                          src={preview.src}
                          controls
                          preload="metadata"
                          onError={() => setPreviewError(true)}
                          onLoadedMetadata={(e) =>
                            setMediaMeta({
                              duration: formatDuration(e.currentTarget.duration) ?? undefined,
                            })
                          }
                          className="w-full"
                        />
                      </div>
                    )}
                    {preview?.type === "image" && preview.src && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={preview.src}
                        alt="Downloaded image preview"
                        onError={() => setPreviewError(true)}
                        className="max-h-[70vh] w-full rounded-2xl object-contain"
                      />
                    )}
                    {preview?.type === "thumbnail" && preview.thumbnail && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={preview.thumbnail}
                        alt="Video preview"
                        loading="lazy"
                        onError={() => setPreviewError(true)}
                        className="w-full rounded-2xl object-cover"
                      />
                    )}
                  </>
                )}
              </div>

              <div>
                {preview?.title && (
                  <p className="text-lg font-semibold leading-snug">{preview.title}</p>
                )}
                <dl className="mt-3 space-y-1.5 text-sm text-slate-300">
                  <div className="flex gap-2">
                    <dt className="text-slate-400">Platform:</dt>
                    <dd className="font-medium text-white">{result.platform.name}</dd>
                  </div>
                  {preview?.author && (
                    <div className="flex gap-2">
                      <dt className="text-slate-400">Creator:</dt>
                      <dd className="font-medium text-white">
                        {preview.authorUrl ? (
                          <a
                            href={preview.authorUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-emerald-300 underline"
                          >
                            {preview.author}
                          </a>
                        ) : (
                          preview.author
                        )}
                      </dd>
                    </div>
                  )}
                  {mediaMeta.duration && (
                    <div className="flex gap-2">
                      <dt className="text-slate-400">Duration:</dt>
                      <dd className="font-medium text-white">{mediaMeta.duration}</dd>
                    </div>
                  )}
                  {mediaMeta.resolution && (
                    <div className="flex gap-2">
                      <dt className="text-slate-400">Resolution:</dt>
                      <dd className="font-medium text-white">{mediaMeta.resolution}</dd>
                    </div>
                  )}
                </dl>

                {format?.kind === "video" && !previewError && (
                  <button
                    type="button"
                    onClick={() => void videoRef.current?.play()}
                    className="mt-5 rounded-2xl border border-emerald-400 px-6 py-3 font-semibold text-emerald-300 transition hover:bg-emerald-400/10 focus:outline-none focus:ring-2 focus:ring-emerald-400"
                  >
                    ▶ Watch Video
                  </button>
                )}

                {result.formats.length > 0 ? (
                  <div className="mt-5">
                    <h3 className="text-sm font-semibold uppercase tracking-wide text-slate-300">
                      Download options
                    </h3>
                    <ul className="mt-3 space-y-3">
                      {result.formats.map((f) => (
                        <li key={f.id}>
                          <button
                            type="button"
                            disabled={download.kind === "downloading"}
                            onClick={() => startDownload(f)}
                            className="flex w-full items-center justify-between gap-3 rounded-2xl bg-[#059669] px-5 py-3.5 font-semibold text-white transition hover:bg-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-400 focus:ring-offset-2 focus:ring-offset-[#0F172A] disabled:cursor-wait disabled:opacity-60"
                          >
                            <span>
                              {downloadLabel(f)} — {f.container.toUpperCase()} · Source quality
                            </span>
                            {formatSize(f.fileSizeBytes) && (
                              <span className="text-sm font-normal text-emerald-100">
                                {formatSize(f.fileSizeBytes)}
                              </span>
                            )}
                          </button>
                        </li>
                      ))}
                    </ul>
                  </div>
                ) : (
                  <p className="mt-5 text-sm text-slate-300">
                    {hasMedia
                      ? "Download isn't available for this platform link."
                      : "No downloadable media found for this link."}
                  </p>
                )}
                {errorFormat && (
                  <p role="alert" className="mt-3 text-sm text-red-300">
                    Download failed.{" "}
                    <a
                      href={errorFormat.directUrl}
                      download
                      rel="noopener noreferrer"
                      className="font-medium underline"
                    >
                      Try downloading directly
                    </a>
                    .
                  </p>
                )}
              </div>
            </div>
          </div>
          <ContentBannerAd />
          </>
        )}
      </div>
    </div>
  );
}
