"use client";

import { useId, useRef, useState } from "react";

type Format = {
  id: string;
  kind: "video" | "audio" | "image";
  container: string;
  qualityLabel: string;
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
  status:
    | "download_ready"
    | "download_option_unverified"
    | "download_unavailable"
    | "unsupported_url";
  statusLabel?: string;
  platform: { id: string; name: string };
  stages?: {
    urlRecognized: boolean;
    platformDetected: boolean;
    metadataRetrieved: boolean;
    mediaRetrievalAvailable: boolean;
    downloadReady: boolean;
  };
  preview: Preview;
  resolvedUrl?: string;
  formats: Format[];
  message: string;
  requiredIntegration?: string;
  officialSteps?: string[];
};

type State =
  | { kind: "idle" }
  | { kind: "analyzing" }
  | { kind: "error"; message: string }
  | { kind: "done"; result: AnalyzeResult };

type DownloadState =
  | { kind: "idle" }
  | { kind: "downloading"; percent: number | null }
  | { kind: "done" }
  | { kind: "error"; message: string };

function formatBytes(bytes?: number): string | null {
  if (!bytes || !Number.isFinite(bytes)) return null;
  const units = ["B", "KB", "MB", "GB"];
  let value = bytes;
  let unit = 0;
  while (value >= 1024 && unit < units.length - 1) {
    value /= 1024;
    unit++;
  }
  return `${value >= 100 ? Math.round(value) : value.toFixed(1)} ${units[unit]}`;
}

function formatDuration(seconds: number): string {
  if (!Number.isFinite(seconds)) return "";
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${m}:${String(s).padStart(2, "0")}`;
}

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
  const [mediaInfo, setMediaInfo] = useState<{ duration?: number; width?: number; height?: number }>({});
  const inputRef = useRef<HTMLInputElement>(null);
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
        message:
          "Please confirm you own this content or have permission to download it.",
      });
      return;
    }
    setState({ kind: "analyzing" });
    setDownload({ kind: "idle" });
    setMediaInfo({});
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
        setState({
          kind: "error",
          message:
            data?.error ??
            "That link could not be analyzed. Please verify it and try again.",
        });
        return;
      }
      setState({ kind: "done", result: data });
    } catch {
      setState({
        kind: "error",
        message:
          "The analyzer could not be reached. If you are previewing the static build locally, run the Cloudflare preview so /api/analyze is available.",
      });
    }
  }

  async function startDownload(format: Format) {
    setDownload({ kind: "downloading", percent: null });
    try {
      const response = await fetch(format.downloadUrl);
      if (!response.ok || !response.body) {
        const data = (await response.json().catch(() => null)) as { error?: string } | null;
        throw new Error(data?.error ?? `Download failed (HTTP ${response.status}).`);
      }
      const total = Number(response.headers.get("content-length") ?? "") || format.fileSizeBytes;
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
      setDownload({ kind: "done" });
    } catch (error) {
      setDownload({
        kind: "error",
        message:
          error instanceof Error
            ? error.message
            : "The download could not be completed. Try the direct host link below.",
      });
    }
  }

  const result = state.kind === "done" ? state.result : null;
  const preview = result?.preview ?? null;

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
            I own this content or have permission to download it, and I agree to
            the{" "}
            <a href="/terms-of-service/" className="font-medium text-emerald-700 underline">
              Terms of Service
            </a>
            .
          </span>
        </label>
      </form>

      <div id={statusId} aria-live="polite" className="mt-4">
        {state.kind === "analyzing" && (
          <p className="rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-600">
            Analyzing link — detecting platform and retrieving available preview and formats…
          </p>
        )}
        {state.kind === "error" && (
          <p role="alert" className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
            {state.message}
          </p>
        )}
        {result && (
          <div className="rounded-3xl border border-slate-200 bg-white p-5 text-left shadow-sm">
            {/* Preview card */}
            {preview?.type === "embed" && preview.embedUrl && (
              <div
                className={`mx-auto w-full overflow-hidden rounded-2xl bg-slate-900 ${
                  result.platform.id === "tiktok" ? "max-w-[340px]" : "max-w-2xl"
                }`}
              >
                <iframe
                  src={preview.embedUrl}
                  title={preview.title ?? `${result.platform.name} video preview`}
                  loading="lazy"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                  allowFullScreen
                  referrerPolicy="strict-origin-when-cross-origin"
                  className={`w-full border-0 ${
                    result.platform.id === "tiktok" ? "aspect-[9/16]" : "aspect-video"
                  }`}
                />
              </div>
            )}
            {preview?.type === "video" && preview.src && (
              <video
                src={preview.src}
                controls
                playsInline
                preload="metadata"
                onLoadedMetadata={(e) => {
                  const v = e.currentTarget;
                  setMediaInfo({ duration: v.duration, width: v.videoWidth, height: v.videoHeight });
                }}
                className="mx-auto max-h-[70vh] w-full max-w-2xl rounded-2xl bg-slate-900"
              />
            )}
            {preview?.type === "audio" && preview.src && (
              <audio
                src={preview.src}
                controls
                preload="metadata"
                onLoadedMetadata={(e) => setMediaInfo({ duration: e.currentTarget.duration })}
                className="w-full"
              />
            )}
            {preview?.type === "image" && preview.src && (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={preview.src}
                alt={preview.title ?? "Media preview"}
                className="mx-auto max-h-[70vh] w-auto rounded-2xl"
              />
            )}
            {preview?.type === "thumbnail" && preview.thumbnail && (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={preview.thumbnail}
                alt={preview.title ?? "Video thumbnail"}
                loading="lazy"
                className="mx-auto w-full max-w-2xl rounded-2xl object-cover"
              />
            )}

            {(preview?.title || preview?.author) && (
              <div className="mt-4">
                {preview.title && (
                  <p className="font-semibold text-slate-900">{preview.title}</p>
                )}
                <p className="mt-0.5 text-sm text-slate-500">
                  {preview.author && (
                    <>
                      by{" "}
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
                      )}{" "}
                      ·{" "}
                    </>
                  )}
                  {result.platform.name}
                  {mediaInfo.duration ? ` · ${formatDuration(mediaInfo.duration)}` : ""}
                  {mediaInfo.width && mediaInfo.height
                    ? ` · ${mediaInfo.width}×${mediaInfo.height}`
                    : ""}
                </p>
                {preview.type === "embed" || preview.type === "thumbnail" ? (
                  <p className="mt-1 text-xs uppercase tracking-wide text-emerald-700">
                    Preview via official {result.platform.name} embed
                  </p>
                ) : null}
              </div>
            )}

            <p
              className={`mt-4 inline-block rounded-full px-3 py-1 text-xs font-semibold uppercase tracking-wide ${
                result.status === "download_ready"
                  ? "bg-emerald-100 text-emerald-800"
                  : result.status === "download_option_unverified"
                    ? "bg-amber-100 text-amber-800"
                    : "bg-slate-200 text-slate-700"
              }`}
            >
              {result.statusLabel ?? result.status}
            </p>
            {result.stages && (
              <ul className="mt-3 grid gap-1 text-sm text-slate-600 sm:grid-cols-2">
                {(
                  [
                    ["URL format recognized", result.stages.urlRecognized],
                    ["Platform detected", result.stages.platformDetected],
                    ["Metadata retrieved", result.stages.metadataRetrieved],
                    ["Media retrieval available", result.stages.mediaRetrievalAvailable],
                    ["Download ready", result.stages.downloadReady],
                  ] as [string, boolean][]
                ).map(([label, ok]) => (
                  <li key={label} className="flex items-center gap-2">
                    <span aria-hidden="true" className={ok ? "text-emerald-600" : "text-slate-400"}>
                      {ok ? "✓" : "✕"}
                    </span>
                    {label}
                  </li>
                ))}
              </ul>
            )}
            {result.resolvedUrl && (
              <p className="mt-3 break-all text-sm text-slate-600">
                Resolved link:{" "}
                <a
                  href={result.resolvedUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-medium text-emerald-700 underline"
                >
                  {result.resolvedUrl}
                </a>
              </p>
            )}
            <p className="mt-3 text-sm leading-relaxed text-slate-700">{result.message}</p>

            {/* Download options — only formats that actually exist */}
            {result.formats.length > 0 && (
              <div className="mt-5">
                <p className="text-sm font-semibold text-slate-900">Available downloads</p>
                <ul className="mt-2 divide-y divide-slate-100 rounded-2xl border border-slate-200">
                  {result.formats.map((format) => (
                    <li
                      key={format.id}
                      className="flex flex-col gap-3 px-4 py-3 sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div>
                        <p className="font-medium text-slate-900">
                          {format.container}
                          {mediaInfo.width && mediaInfo.height && format.kind === "video"
                            ? ` — ${mediaInfo.width}×${mediaInfo.height}`
                            : ""}
                          {formatBytes(format.fileSizeBytes)
                            ? ` · ${formatBytes(format.fileSizeBytes)}`
                            : ""}
                        </p>
                        <p className="text-sm text-slate-500">{format.qualityLabel}</p>
                      </div>
                      <button
                        type="button"
                        disabled={download.kind === "downloading"}
                        onClick={() => startDownload(format)}
                        className="shrink-0 rounded-2xl bg-emerald-600 px-6 py-3 font-semibold text-white transition hover:bg-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:ring-offset-2 disabled:cursor-wait disabled:opacity-60"
                      >
                        {download.kind === "downloading"
                          ? download.percent !== null
                            ? `Downloading… ${download.percent}%`
                            : "Downloading…"
                          : `⬇ Download ${format.container}`}
                      </button>
                    </li>
                  ))}
                </ul>
                {download.kind === "done" && (
                  <p className="mt-3 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
                    Download completed — check your device&apos;s downloads.
                  </p>
                )}
                {download.kind === "error" && (
                  <p role="alert" className="mt-3 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
                    {download.message}{" "}
                    <a
                      href={result.formats[0].directUrl}
                      download
                      rel="noopener noreferrer"
                      className="font-medium underline"
                    >
                      Download directly from the host instead
                    </a>
                    .
                  </p>
                )}
              </div>
            )}

            {result.requiredIntegration && result.formats.length === 0 && (
              <p className="mt-4 rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm leading-relaxed text-slate-700">
                <span className="font-semibold text-slate-900">What integration is missing: </span>
                {result.requiredIntegration}
              </p>
            )}
            {result.officialSteps && result.officialSteps.length > 0 && (
              <div className="mt-4">
                <p className="text-sm font-semibold text-slate-900">Authorised ways to save it:</p>
                <ol className="mt-2 list-decimal space-y-1.5 pl-5 text-sm leading-relaxed text-slate-700">
                  {result.officialSteps.map((step) => (
                    <li key={step}>{step}</li>
                  ))}
                </ol>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
