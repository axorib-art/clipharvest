"use client";

import { useId, useRef, useState } from "react";

type ResolveResult = {
  status:
    | "download_ready"
    | "download_option_unverified"
    | "download_unavailable"
    | "unsupported_url";
  statusLabel?: string;
  platform: string;
  stages?: {
    urlRecognized: boolean;
    platformDetected: boolean;
    metadataRetrieved: boolean;
    mediaRetrievalAvailable: boolean;
    downloadReady: boolean;
  };
  message: string;
  options?: { label: string; url: string; kind: string }[];
  metadata?: { title?: string; author?: string; thumbnail?: string } | null;
  officialSteps?: string[];
};

type State =
  | { kind: "idle" }
  | { kind: "loading" }
  | { kind: "error"; message: string }
  | { kind: "done"; result: ResolveResult };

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
    if (!rights) {
      setState({
        kind: "error",
        message:
          "Please confirm you own this content or have permission to download it.",
      });
      return;
    }
    setState({ kind: "loading" });
    try {
      const response = await fetch("/api/resolve", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ url: url.trim(), rightsConfirmed: true, platform }),
      });
      const data = (await response.json().catch(() => null)) as
        | (ResolveResult & { error?: string })
        | null;
      if (!response.ok || !data) {
        setState({
          kind: "error",
          message:
            data?.error ??
            "That link could not be checked. Please verify it and try again.",
        });
        return;
      }
      setState({ kind: "done", result: data });
    } catch {
      setState({
        kind: "error",
        message:
          "The checker could not be reached. If you are previewing the static build locally, run the Cloudflare preview so /api/resolve is available.",
      });
    }
  }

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
            disabled={state.kind === "loading"}
            className="rounded-2xl bg-emerald-600 px-7 py-3.5 text-base font-semibold text-white shadow-sm transition hover:bg-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:ring-offset-2 disabled:cursor-wait disabled:opacity-60"
          >
            {state.kind === "loading" ? "Checking…" : "Check link"}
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
        {state.kind === "error" && (
          <p role="alert" className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
            {state.message}
          </p>
        )}
        {state.kind === "done" && (
          <div className="rounded-3xl border border-slate-200 bg-white p-5 text-left shadow-sm">
            {state.result.metadata?.title && (
              <div className="mb-4 flex items-start gap-4">
                {state.result.metadata.thumbnail && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={state.result.metadata.thumbnail}
                    alt=""
                    width={120}
                    height={68}
                    loading="lazy"
                    className="h-[68px] w-[120px] shrink-0 rounded-xl object-cover"
                  />
                )}
                <div className="min-w-0">
                  <p className="font-semibold text-slate-900">{state.result.metadata.title}</p>
                  {state.result.metadata.author && (
                    <p className="mt-0.5 text-sm text-slate-500">by {state.result.metadata.author}</p>
                  )}
                  <p className="mt-1 text-xs uppercase tracking-wide text-emerald-700">
                    Public metadata via official oEmbed
                  </p>
                </div>
              </div>
            )}
            <p
              className={`inline-block rounded-full px-3 py-1 text-xs font-semibold uppercase tracking-wide ${
                state.result.status === "download_ready"
                  ? "bg-emerald-100 text-emerald-800"
                  : state.result.status === "download_option_unverified"
                    ? "bg-amber-100 text-amber-800"
                    : "bg-slate-200 text-slate-700"
              }`}
            >
              {state.result.statusLabel ?? state.result.status}
            </p>
            {state.result.stages && (
              <ul className="mt-3 grid gap-1 text-sm text-slate-600 sm:grid-cols-2">
                {(
                  [
                    ["URL format recognized", state.result.stages.urlRecognized],
                    ["Platform detected", state.result.stages.platformDetected],
                    ["Metadata retrieved", state.result.stages.metadataRetrieved],
                    ["Media retrieval available", state.result.stages.mediaRetrievalAvailable],
                    ["Download ready", state.result.stages.downloadReady],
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
            <p className="mt-3 text-sm leading-relaxed text-slate-700">{state.result.message}</p>
            {state.result.options && state.result.options.length > 0 && (
              <div className="mt-4 flex flex-wrap gap-3">
                {state.result.options.map((option) => (
                  <a
                    key={option.url}
                    href={option.url}
                    download
                    rel="noopener noreferrer"
                    className="rounded-2xl bg-emerald-600 px-6 py-3 font-semibold text-white transition hover:bg-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:ring-offset-2"
                  >
                    ⬇ {option.label}
                  </a>
                ))}
              </div>
            )}
            {state.result.officialSteps && state.result.officialSteps.length > 0 && (
              <div className="mt-4">
                <p className="text-sm font-semibold text-slate-900">Authorised ways to save it:</p>
                <ol className="mt-2 list-decimal space-y-1.5 pl-5 text-sm leading-relaxed text-slate-700">
                  {state.result.officialSteps.map((step) => (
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
