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
          <p className="rounded-2xl border border-slate-200 bg-white px-4 py-3 text-center text-sm text-slate-600">
            Analyzing…
          </p>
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
          <div className="rounded-3xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
            {preview?.type === "embed" && preview.embedUrl && (
              <div className="overflow-hidden rounded-2xl bg-slate-900">
                <iframe
                  src={preview.embedUrl}
                  title={`${result.platform.name} video`}
                  loading="lazy"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                  allowFullScreen
                  referrerPolicy="strict-origin-when-cross-origin"
                  className={`block border-0 ${
                    EMBED_CLASS[result.platform.id] ?? "mx-auto aspect-video w-full max-w-2xl"
                  }`}
                />
              </div>
            )}
            {preview?.type === "video" && preview.src && (
              <video
                ref={videoRef}
                src={preview.src}
                controls
                playsInline
                preload="metadata"
                className="mx-auto max-h-[70vh] w-full max-w-2xl rounded-2xl bg-slate-900"
              />
            )}
            {preview?.type === "audio" && preview.src && (
              <audio src={preview.src} controls preload="metadata" className="w-full" />
            )}
            {preview?.type === "image" && preview.src && (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={preview.src}
                alt="Downloaded image preview"
                className="mx-auto max-h-[70vh] w-auto rounded-2xl"
              />
            )}
            {preview?.type === "thumbnail" && preview.thumbnail && (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={preview.thumbnail}
                alt="Video preview"
                loading="lazy"
                className="mx-auto w-full max-w-2xl rounded-2xl object-cover"
              />
            )}

            {(preview?.title || preview?.author || result.platform.name) && (
              <div className="mt-4 text-center">
                {preview?.title && (
                  <p className="font-semibold text-slate-900">{preview.title}</p>
                )}
                <p className="mt-1 text-sm text-slate-600">
                  Platform: {result.platform.name}
                  {preview?.author && (
                    <>
                      {" · Creator: "}
                      {preview.authorUrl ? (
                        <a
                          href={preview.authorUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="font-medium text-emerald-700 underline"
                        >
                          {preview.author}
                        </a>
                      ) : (
                        preview.author
                      )}
                    </>
                  )}
                </p>
              </div>
            )}

            {format?.kind === "video" && (
              <div className="mt-4 flex justify-center">
                <button
                  type="button"
                  onClick={() => void videoRef.current?.play()}
                  className="rounded-2xl border border-emerald-600 px-7 py-3.5 font-semibold text-emerald-700 transition hover:bg-emerald-50 focus:outline-none focus:ring-2 focus:ring-emerald-600"
                >
                  ▶ Watch Video
                </button>
              </div>
            )}

            {result.formats.length > 0 ? (
              <div className="mx-auto mt-5 max-w-2xl rounded-2xl border border-slate-200 bg-slate-50 p-4">
                <h3 className="text-sm font-semibold uppercase tracking-wide text-slate-700">
                  Download options
                </h3>
                <ul className="mt-3 divide-y divide-slate-200">
                  {result.formats.map((f) => (
                    <li
                      key={f.id}
                      className="flex flex-wrap items-center justify-between gap-3 py-3"
                    >
                      <span className="text-sm text-slate-700">
                        <span className="font-semibold text-slate-900">
                          {f.container.toUpperCase()}
                        </span>{" "}
                        — Source quality
                        {formatSize(f.fileSizeBytes) && <> — {formatSize(f.fileSizeBytes)}</>}
                      </span>
                      <button
                        type="button"
                        disabled={download.kind === "downloading"}
                        onClick={() => startDownload(f)}
                        className="rounded-2xl bg-emerald-600 px-6 py-3 font-semibold text-white transition hover:bg-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:ring-offset-2 disabled:cursor-wait disabled:opacity-60"
                      >
                        {downloadLabel(f)}
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            ) : (
              <p className="mt-4 text-center text-sm text-slate-600">
                {hasMedia
                  ? "Download isn't available for this platform link."
                  : "No downloadable media found for this link."}
              </p>
            )}
            {errorFormat && (
              <p role="alert" className="mt-3 text-center text-sm text-red-700">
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
            <ContentBannerAd />
          </div>
        )}
      </div>
    </div>
  );
}
