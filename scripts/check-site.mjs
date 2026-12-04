/**
 * Post-build site check: verifies every expected page was exported with a
 * unique title, meta description, canonical URL and H1; that sitemap.xml
 * and robots.txt exist; and that internal links resolve to exported pages.
 * Run after `npm run build`:  npm run check:site
 */
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";

const OUT = new URL("../out", import.meta.url).pathname;
const failures = [];
const warnings = [];

function walk(dir) {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    return statSync(path).isDirectory() ? walk(path) : [path];
  });
}

if (!existsSync(OUT)) {
  console.error("out/ not found — run `npm run build` first.");
  process.exit(1);
}

const htmlFiles = walk(OUT).filter((f) => f.endsWith("index.html") || f.endsWith("404.html"));
const titles = new Map();
const routes = new Set();

for (const file of htmlFiles) {
  const html = readFileSync(file, "utf8");
  const route = file.replace(OUT, "").replace(/index\.html$/, "").replace(/404\.html$/, "/404/");
  routes.add(route === "" ? "/" : route);
  if (route.includes("404") || route.includes("_not-found")) continue;

  const title = html.match(/<title>([^<]+)<\/title>/)?.[1];
  const description = html.match(/<meta name="description" content="([^"]+)"/)?.[1];
  const canonical = html.match(/<link rel="canonical" href="([^"]+)"/)?.[1];
  const h1Count = (html.match(/<h1[\s>]/g) ?? []).length;

  if (!title) failures.push(`${route}: missing <title>`);
  else if (titles.has(title)) failures.push(`${route}: duplicate title with ${titles.get(title)}`);
  else titles.set(title, route);
  if (!description || description.length < 50) failures.push(`${route}: missing/short meta description`);
  if (!canonical) failures.push(`${route}: missing canonical`);
  if (h1Count !== 1) failures.push(`${route}: expected exactly one <h1>, found ${h1Count}`);
  if (!html.includes('property="og:title"')) warnings.push(`${route}: missing og:title`);
}

// Internal link integrity
for (const file of htmlFiles) {
  const html = readFileSync(file, "utf8");
  for (const match of html.matchAll(/href="(\/[^"#?]*)"/g)) {
    const href = match[1];
    if (href.startsWith("/_next/") || href.includes(".")) continue;
    const normalised = href.endsWith("/") ? href : `${href}/`;
    if (!routes.has(normalised)) failures.push(`${file.replace(OUT, "")}: broken internal link ${href}`);
  }
}

for (const required of ["sitemap.xml", "robots.txt", "favicon.ico", "favicon-32.png", "apple-touch-icon.png", "clipharvest-logo.png", "og.png", "manifest.webmanifest"]) {
  if (!existsSync(join(OUT, required))) failures.push(`missing ${required} in export`);
}

const sitemap = existsSync(join(OUT, "sitemap.xml")) ? readFileSync(join(OUT, "sitemap.xml"), "utf8") : "";
const sitemapUrls = (sitemap.match(/<url>/g) ?? []).length;
if (sitemapUrls < 20) failures.push(`sitemap has only ${sitemapUrls} URLs`);

console.log(`Pages exported: ${routes.size}`);
console.log(`Unique titles: ${titles.size}`);
console.log(`Sitemap URLs: ${sitemapUrls}`);
for (const w of warnings) console.log(`WARN: ${w}`);
if (failures.length > 0) {
  for (const f of failures) console.error(`FAIL: ${f}`);
  process.exit(1);
}
console.log("Site check passed.");
