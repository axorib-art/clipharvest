// Decodes the official brand assets (stored as base64 text so they can be
// versioned through text-only tooling) into public/ before each build.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const assets = [
  "clipharvest-logo.png",
  "icon-512.webp",
  "icon-192.png",
  "apple-touch-icon.png",
  "favicon-32.png",
  "favicon-16.png",
  "og.png",
];
mkdirSync(join(root, "public"), { recursive: true });
const decoded = {};
for (const name of assets) {
  const b64 = readFileSync(join(root, "src/assets", `${name}.b64`), "utf8").trim();
  decoded[name] = Buffer.from(b64, "base64");
  writeFileSync(join(root, "public", name), decoded[name]);
}
// favicon.ico embedding the 16px and 32px PNGs (supported by modern browsers).
const images = [
  { size: 16, data: decoded["favicon-16.png"] },
  { size: 32, data: decoded["favicon-32.png"] },
];
const header = Buffer.alloc(6);
header.writeUInt16LE(0, 0); header.writeUInt16LE(1, 2); header.writeUInt16LE(images.length, 4);
let offset = 6 + images.length * 16;
const entries = images.map(({ size, data }) => {
  const e = Buffer.alloc(16);
  e[0] = size; e[1] = size; e[2] = 0; e[3] = 0;
  e.writeUInt16LE(1, 4); e.writeUInt16LE(32, 6);
  e.writeUInt32LE(data.length, 8); e.writeUInt32LE(offset, 12);
  offset += data.length;
  return e;
});
writeFileSync(join(root, "public/favicon.ico"), Buffer.concat([header, ...entries, ...images.map(i => i.data)]));
console.log("Brand assets prepared:", assets.join(", "), "+ favicon.ico");
