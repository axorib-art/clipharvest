/**
 * Deploy ClipHarvest via the Cloudflare API through the Muse Cloudflare
 * connector CLI (/opt/hatch/bin/cloudflare). Alternative to `wrangler deploy`
 * for environments where Wrangler has no login but the connector does.
 *
 * Flow (official Workers Static Assets direct-upload API):
 *   1. POST assets-upload-session with a manifest of out/
 *   2. POST workers/assets/upload?base64=true in small chunks
 *   3. PUT workers/scripts/clipharvest with metadata + bundled worker
 *   4. Enable the workers.dev subdomain
 * No tokens are printed. Build first with the real NEXT_PUBLIC_SITE_URL.
 */
import { execFileSync } from "node:child_process";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import zlib from "node:zlib";

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const outDir = path.join(root, "out");
const SITE_URL = process.env.SITE_URL ?? "https://clipharvest.axorib.workers.dev";
const SCRIPT = "clipharvest";

function cfExecute(code) {
  const args = JSON.stringify({ code });
  const stdout = execFileSync("/opt/hatch/bin/cloudflare", ["execute", "--arguments-json", args], {
    encoding: "utf8",
    maxBuffer: 10 * 1024 * 1024,
  });
  const parsed = JSON.parse(stdout);
  const text = parsed.content?.[0]?.text ?? "";
  try {
    return JSON.parse(text);
  } catch {
    return text;
  }
}

const MIME = {
  html: "text/html", js: "application/javascript", css: "text/css",
  txt: "text/plain", xml: "application/xml", svg: "image/svg+xml",
  json: "application/json", webmanifest: "application/manifest+json",
  png: "image/png", jpg: "image/jpeg", ico: "image/x-icon",
};

function collect(dir, base = "", acc = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    const rel = path.join(base, entry.name);
    if (entry.isDirectory()) collect(full, rel, acc);
    else if (entry.isFile()) {
      const content = fs.readFileSync(full);
      const ext = path.extname(rel).substring(1);
      const hash = crypto.createHash("sha256")
        .update(content.toString("base64") + ext).digest("hex").slice(0, 32);
      acc.push({
        manifestPath: "/" + rel.replace(/\\/g, "/"),
        hash, size: content.length,
        // Large files travel gzip-compressed to stay under argv limits;
        // the execute snippet decompresses and re-encodes as base64.
        ...(content.length > 2_000
          ? { gz: zlib.gzipSync(content, { level: 9 }).toString("base64") }
          : { b64: content.toString("base64") }),
        type: MIME[ext] ?? "application/octet-stream",
      });
    }
  }
  return acc;
}

const files = collect(outDir);
const manifest = Object.fromEntries(files.map((f) => [f.manifestPath, { hash: f.hash, size: f.size }]));
console.log(`Manifest: ${files.length} files`);

const session = cfExecute(
  `async () => { const manifest = ${JSON.stringify(manifest)}; ` +
  `const r = await cloudflare.request({method:'POST', path:\`/accounts/\${accountId}/workers/scripts/${SCRIPT}/assets-upload-session\`, body:{manifest}}); return r.result; }`,
);
if (!session?.jwt) throw new Error("No upload session JWT returned");
const needed = new Set((session.buckets ?? []).flat());
console.log(`Upload session ok; ${needed.size} files to upload`);

let completionJwt = needed.size === 0 ? session.jwt : null;
const toUpload = files.filter((f) => needed.has(f.hash));
const chunks = [];
let cur = [], size = 0;
for (const f of toUpload) {
  const len = (f.b64 ?? f.gz).length;
  if (cur.length && size + len > 100_000) { chunks.push(cur); cur = []; size = 0; }
  cur.push(f); size += len;
}
if (cur.length) chunks.push(cur);

for (let i = 0; i < chunks.length; i++) {
  const payload = Object.fromEntries(chunks[i].map((f) => [f.hash, { b64: f.b64, gz: f.gz, type: f.type }]));
  const result = cfExecute(
    `async () => { const payload = ${JSON.stringify(payload)}; const form = new FormData(); ` +
    `for (const [hash, f] of Object.entries(payload)) { let b64 = f.b64; ` +
    `if (f.gz) { const bytes = Uint8Array.from(atob(f.gz), c => c.charCodeAt(0)); ` +
    `const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip')); ` +
    `const buf = new Uint8Array(await new Response(stream).arrayBuffer()); ` +
    `let bin = ''; for (let j = 0; j < buf.length; j += 8192) bin += String.fromCharCode(...buf.subarray(j, j + 8192)); b64 = btoa(bin); } ` +
    `form.append(hash, new Blob([b64], {type: f.type}), hash); } ` +
    `const r = await cloudflare.request({method:'POST', path:\`/accounts/\${accountId}/workers/assets/upload\`, query:{base64:true}, body:form, headers:{Authorization:'Bearer ${session.jwt}'}}); return r; }`,
  );
  const res = result?.result ?? result;
  if (res?.jwt) completionJwt = res.jwt;
  console.log(`Uploaded chunk ${i + 1}/${chunks.length}`);
}
if (!completionJwt) throw new Error("Upload finished without a completion JWT");

// Bundle the Worker (esbuild ships with wrangler's dependency tree).
const bundlePath = path.join(root, ".worker-bundle.js");
execFileSync(path.join(root, "node_modules/.bin/esbuild"), [
  path.join(root, "worker/index.ts"), "--bundle", "--format=esm",
  "--platform=neutral", `--outfile=${bundlePath}`,
], { stdio: "inherit" });
const workerCode = fs.readFileSync(bundlePath, "utf8");
fs.unlinkSync(bundlePath);

const metadata = {
  main_module: "worker.js",
  compatibility_date: "2026-12-01",
  assets: {
    jwt: completionJwt,
    config: {
      html_handling: "auto-trailing-slash",
      not_found_handling: "404-page",
      run_worker_first: ["/api/*"],
    },
  },
  bindings: [
    { type: "assets", name: "ASSETS" },
    { type: "plain_text", name: "SITE_URL", text: SITE_URL },
  ],
  observability: { enabled: true },
};

const deployed = cfExecute(
  `async () => { const form = new FormData(); ` +
  `form.append('metadata', new Blob([${JSON.stringify(JSON.stringify(metadata))}], {type:'application/json'})); ` +
  `form.append('worker.js', new Blob([${JSON.stringify(workerCode)}], {type:'application/javascript+module'}), 'worker.js'); ` +
  `const r = await cloudflare.request({method:'PUT', path:\`/accounts/\${accountId}/workers/scripts/${SCRIPT}\`, body:form}); ` +
  `return {success: r.success, id: r.result?.id, modified_on: r.result?.modified_on}; }`,
);
console.log("Script deployed:", JSON.stringify(deployed));

const subdomain = cfExecute(
  `async () => { const r = await cloudflare.request({method:'POST', path:\`/accounts/\${accountId}/workers/scripts/${SCRIPT}/subdomain\`, body:{enabled:true, previews_enabled:true}}); return r.result ?? r; }`,
);
console.log("Subdomain:", JSON.stringify(subdomain));
console.log(`Live URL: ${SITE_URL}/`);
