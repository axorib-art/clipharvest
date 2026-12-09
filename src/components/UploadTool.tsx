"use client";

import { useRef, useState } from "react";

/**
 * User-uploaded media tool. Everything happens in the browser:
 * the file is never sent to a server. Video/audio pages offer a
 * download of the original; the audio page can also extract the
 * audio track to a WAV file locally.
 */
export default function UploadTool({ mode }: { mode: "video" | "audio" }) {
  const [file, setFile] = useState<File | null>(null);
  const [objectUrl, setObjectUrl] = useState<string | null>(null);
  const [status, setStatus] = useState<string>("");
  const [busy, setBusy] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  function onPick(picked: File | null) {
    if (objectUrl) URL.revokeObjectURL(objectUrl);
    setFile(picked);
    setObjectUrl(picked ? URL.createObjectURL(picked) : null);
    setStatus(
      picked
        ? "Processed locally in your browser — nothing is uploaded."
        : "",
    );
  }

  async function extractAudio() {
    if (!file) return;
    setBusy(true);
    try {
      setStatus("Reading file…");
      const buffer = await file.arrayBuffer();
      setStatus("Decoding audio…");
      const ctx = new AudioContext();
      const audio = await ctx.decodeAudioData(buffer);
      setStatus("Encoding WAV…");
      // Let the stage text paint before the synchronous encode.
      await new Promise((resolve) => setTimeout(resolve, 0));
      const wav = encodeWav(audio);
      const url = URL.createObjectURL(new Blob([wav], { type: "audio/wav" }));
      const a = document.createElement("a");
      a.href = url;
      a.download = file.name.replace(/\.[^.]+$/, "") + ".wav";
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 10_000);
      setStatus("Audio extracted and downloaded as WAV.");
      await ctx.close();
    } catch {
      setStatus(
        "Your browser could not decode this file's audio. Try an MP4, WebM, MP3 or M4A file you own.",
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <section
      aria-labelledby="upload-heading"
      className="mt-10 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6"
    >
      <h2 id="upload-heading" className="text-xl font-bold tracking-tight text-slate-900">
        {mode === "audio" ? "Extract audio from your own file" : "Download your own uploaded file"}
      </h2>
      <p className="mt-2 text-sm leading-relaxed text-slate-600">
        Choose a {mode === "audio" ? "video or audio" : "video"} file you own.
        It stays on your device — ClipHarvest processes it in your browser and
        never uploads it to a server.
      </p>
      <input
        ref={inputRef}
        type="file"
        accept={mode === "audio" ? "video/*,audio/*" : "video/*"}
        className="sr-only"
        aria-label="Choose your media file"
        onChange={(e) => onPick(e.target.files?.[0] ?? null)}
      />
      {file && (
        <dl className="mt-4 grid gap-2 rounded-2xl border border-slate-200 bg-slate-50 p-4 text-sm sm:grid-cols-3">
          <div className="min-w-0">
            <dt className="font-semibold text-slate-700">File name</dt>
            <dd className="truncate text-slate-600" title={file.name}>{file.name}</dd>
          </div>
          <div>
            <dt className="font-semibold text-slate-700">Format / type</dt>
            <dd className="text-slate-600">
              {(file.name.split(".").pop() ?? "").toUpperCase() || "Unknown"}
              {file.type ? ` (${file.type})` : ""}
            </dd>
          </div>
          <div>
            <dt className="font-semibold text-slate-700">Size</dt>
            <dd className="text-slate-600">{formatSize(file.size)}</dd>
          </div>
        </dl>
      )}
      <div className="mt-4 flex flex-wrap gap-3">
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          className="rounded-2xl border border-emerald-600 px-6 py-3 font-semibold text-emerald-700 transition hover:bg-emerald-50 focus:outline-none focus:ring-2 focus:ring-emerald-600"
        >
          Choose file
        </button>
        {file && objectUrl && (
          <a
            href={objectUrl}
            download={file.name}
            className="rounded-2xl bg-emerald-600 px-6 py-3 font-semibold text-white transition hover:bg-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:ring-offset-2"
          >
            ⬇ Download original
          </a>
        )}
        {mode === "audio" && file && (
          <button
            type="button"
            disabled={busy}
            onClick={extractAudio}
            className="rounded-2xl bg-slate-900 px-6 py-3 font-semibold text-white transition hover:bg-slate-700 focus:outline-none focus:ring-2 focus:ring-emerald-600 disabled:opacity-60"
          >
            {busy ? "Extracting…" : "Extract audio (WAV)"}
          </button>
        )}
      </div>
      {file && objectUrl && mode === "video" && (
        <video src={objectUrl} controls className="mt-4 max-h-72 w-full rounded-2xl bg-black" />
      )}
      {file && objectUrl && mode === "audio" && file.type.startsWith("audio/") && (
        <audio src={objectUrl} controls className="mt-4 w-full" />
      )}
      <p aria-live="polite" className="mt-3 text-sm text-slate-600">{status}</p>
    </section>
  );
}

function encodeWav(audio: AudioBuffer): ArrayBuffer {
  const channels = Math.min(audio.numberOfChannels, 2);
  const sampleRate = audio.sampleRate;
  const frames = audio.length;
  const bytesPerSample = 2;
  const blockAlign = channels * bytesPerSample;
  const dataSize = frames * blockAlign;
  const buffer = new ArrayBuffer(44 + dataSize);
  const view = new DataView(buffer);
  const writeString = (offset: number, text: string) => {
    for (let i = 0; i < text.length; i++) view.setUint8(offset + i, text.charCodeAt(i));
  };
  writeString(0, "RIFF");
  view.setUint32(4, 36 + dataSize, true);
  writeString(8, "WAVEfmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, channels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * blockAlign, true);
  view.setUint16(32, blockAlign, true);
  view.setUint16(34, 16, true);
  writeString(36, "data");
  view.setUint32(40, dataSize, true);
  const channelData = Array.from({ length: channels }, (_, c) => audio.getChannelData(c));
  let offset = 44;
  for (let i = 0; i < frames; i++) {
    for (let c = 0; c < channels; c++) {
      const sample = Math.max(-1, Math.min(1, channelData[c][i]));
      view.setInt16(offset, sample * 0x7fff, true);
      offset += 2;
    }
  }
  return buffer;
}

function formatSize(bytes: number): string {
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
