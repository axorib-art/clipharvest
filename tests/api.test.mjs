import assert from "node:assert/strict";
import { beforeEach, test } from "node:test";
import {
  __resetRateLimit,
  directMediaOption,
  handleApi,
  isPrivateHost,
  validateUrl,
} from "../worker/core.ts";

const ORIGIN = "https://clipharvest.example.com";

function resolveRequest(body, headers = {}) {
  return new Request(`${ORIGIN}/api/resolve`, {
    method: "POST",
    headers: { "content-type": "application/json", origin: ORIGIN, ...headers },
    body: JSON.stringify(body),
  });
}

const noFetch = async () => {
  throw new Error("fetch must not be called");
};

beforeEach(() => __resetRateLimit());

test("health endpoint", async () => {
  const res = await handleApi(new Request(`${ORIGIN}/api/health`), noFetch);
  assert.equal(res.status, 200);
  assert.equal((await res.json()).ok, true);
});

test("platforms endpoint lists providers honestly", async () => {
  const res = await handleApi(new Request(`${ORIGIN}/api/platforms`), noFetch);
  const data = await res.json();
  assert.equal(res.status, 200);
  assert.ok(data.platforms.length >= 7);
  assert.ok(data.platforms.every((p) => p.directFileDownload === false));
  assert.equal(data.directMedia.directFileDownload, true);
});

const headOk = (contentType) => async (url, init) => {
  assert.equal(init.method, "HEAD");
  return new Response(null, { status: 200, headers: { "content-type": contentType } });
};

test("direct MP4 link verified by HEAD returns download_ready", async () => {
  const res = await handleApi(
    resolveRequest({ url: "https://cdn.example.com/my-video.mp4", rightsConfirmed: true }),
    headOk("video/mp4"),
  );
  const data = await res.json();
  assert.equal(res.status, 200);
  assert.equal(data.status, "download_ready");
  assert.equal(data.stages.downloadReady, true);
  assert.equal(data.options[0].kind, "video");
});

test("direct link to missing file is download_unavailable with no options", async () => {
  const res = await handleApi(
    resolveRequest({ url: "https://cdn.example.com/gone.mp4", rightsConfirmed: true }),
    async () => new Response(null, { status: 404 }),
  );
  const data = await res.json();
  assert.equal(data.status, "download_unavailable");
  assert.equal(data.options.length, 0);
});

test("direct link host unreachable is labelled unverified, never ready", async () => {
  const res = await handleApi(
    resolveRequest({ url: "https://cdn.example.com/my-video.mp4", rightsConfirmed: true }),
    async () => { throw new Error("down"); },
  );
  const data = await res.json();
  assert.equal(data.status, "download_option_unverified");
  assert.equal(data.stages.downloadReady, false);
  assert.equal(data.options.length, 1);
});

test("direct MP3 link returns audio option", async () => {
  const res = await handleApi(
    resolveRequest({ url: "https://example.com/episode.mp3?dl=1", rightsConfirmed: true }),
    headOk("audio/mpeg"),
  );
  const data = await res.json();
  assert.equal(data.options[0].kind, "audio");
});

test("rights confirmation is required", async () => {
  const res = await handleApi(
    resolveRequest({ url: "https://example.com/a.mp4", rightsConfirmed: false }),
    noFetch,
  );
  assert.equal(res.status, 400);
});

test("rejects http, credentials, private hosts and bare IPs (SSRF)", async () => {
  for (const url of [
    "http://example.com/a.mp4",
    "https://user:pass@example.com/a.mp4",
    "https://localhost/a.mp4",
    "https://127.0.0.1/a.mp4",
    "https://169.254.169.254/latest/meta-data/",
    "https://192.168.1.1/a.mp4",
    "https://example.com:8080/a.mp4",
    "not a url",
  ]) {
    const res = await handleApi(resolveRequest({ url, rightsConfirmed: true }), noFetch);
    assert.equal(res.status, 400, url);
  }
});

test("unknown page link is an honest 422", async () => {
  const res = await handleApi(
    resolveRequest({ url: "https://example.com/some/page", rightsConfirmed: true }),
    noFetch,
  );
  assert.equal(res.status, 422);
});

test("TikTok link uses official oEmbed and returns unsupported + official steps", async () => {
  let calledUrl = "";
  const fakeFetch = async (url) => {
    calledUrl = String(url);
    return new Response(
      JSON.stringify({ title: "My video", author_name: "me", thumbnail_url: "https://p16.example.com/t.jpg" }),
      { status: 200, headers: { "content-type": "application/json" } },
    );
  };
  const res = await handleApi(
    resolveRequest({ url: "https://www.tiktok.com/@me/video/123", rightsConfirmed: true }),
    fakeFetch,
  );
  const data = await res.json();
  assert.equal(res.status, 200);
  assert.equal(data.status, "download_unavailable");
  assert.equal(data.stages.metadataRetrieved, true);
  assert.equal(data.stages.mediaRetrievalAvailable, false);
  assert.equal(data.platform, "tiktok");
  assert.equal(data.metadata.title, "My video");
  assert.ok(data.officialSteps.length > 0);
  assert.ok(calledUrl.startsWith("https://www.tiktok.com/oembed?url="));
});

test("Instagram link does not fetch anything (no public oEmbed)", async () => {
  const res = await handleApi(
    resolveRequest({ url: "https://www.instagram.com/reel/ABC123/", rightsConfirmed: true }),
    noFetch,
  );
  const data = await res.json();
  assert.equal(data.status, "download_unavailable");
  assert.equal(data.platform, "instagram");
  assert.equal(data.metadata, null);
});

test("oEmbed failure still returns honest guidance", async () => {
  const failingFetch = async () => new Response("nope", { status: 404 });
  const res = await handleApi(
    resolveRequest({ url: "https://www.youtube.com/watch?v=abc123", rightsConfirmed: true }),
    failingFetch,
  );
  const data = await res.json();
  assert.equal(res.status, 200);
  assert.equal(data.platform, "youtube");
  assert.equal(data.metadata, null);
});

test("cross-origin POST is rejected", async () => {
  const res = await handleApi(
    resolveRequest(
      { url: "https://example.com/a.mp4", rightsConfirmed: true },
      { origin: "https://evil.example.com" },
    ),
    noFetch,
  );
  assert.equal(res.status, 403);
});

test("rate limiting kicks in", async () => {
  let last;
  for (let i = 0; i < 35; i++) {
    last = await handleApi(
      resolveRequest({ url: "https://example.com/a.mp4", rightsConfirmed: true }),
      headOk("video/mp4"),
    );
  }
  assert.equal(last.status, 429);
});

test("validateUrl / isPrivateHost / directMediaOption units", () => {
  assert.equal(validateUrl("https://example.com/x.mp4").ok, true);
  assert.equal(validateUrl("").ok, false);
  assert.equal(isPrivateHost("10.0.0.5"), true);
  assert.equal(isPrivateHost("example.com"), false);
  assert.equal(directMediaOption(new URL("https://example.com/a.webm")).kind, "video");
  assert.equal(directMediaOption(new URL("https://example.com/page")), null);
});
