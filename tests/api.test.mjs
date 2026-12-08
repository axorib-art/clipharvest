import assert from "node:assert/strict";
import { beforeEach, test } from "node:test";
import {
  __resetRateLimit,
  directMediaOption,
  handleApi,
  isPrivateHost,
  officialEmbedUrl,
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
  assert.equal(data.metadata.embedUrl, "https://www.instagram.com/reel/ABC123/embed/");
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
  assert.equal(data.metadata.embedUrl, "https://www.youtube-nocookie.com/embed/abc123");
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

function analyzeRequest(body, headers = {}) {
  return new Request(`${ORIGIN}/api/analyze`, {
    method: "POST",
    headers: { "content-type": "application/json", origin: ORIGIN, ...headers },
    body: JSON.stringify(body),
  });
}

test("analyze direct MP4 returns preview + one real format with size", async () => {
  const fakeFetch = async () =>
    new Response(null, {
      status: 200,
      headers: { "content-type": "video/mp4", "content-length": "1048576" },
    });
  const res = await handleApi(
    analyzeRequest({ url: "https://cdn.example.com/my-video.mp4", rightsConfirmed: true }),
    fakeFetch,
  );
  const data = await res.json();
  assert.equal(data.status, "download_ready");
  assert.equal(data.preview.type, "video");
  assert.equal(data.preview.src, "https://cdn.example.com/my-video.mp4");
  assert.equal(data.formats.length, 1);
  assert.equal(data.formats[0].container, "MP4");
  assert.equal(data.formats[0].fileSizeBytes, 1048576);
  assert.ok(data.formats[0].downloadUrl.startsWith("/api/download?url="));
});

test("analyze TikTok returns official embed preview, no fake formats", async () => {
  const fakeFetch = async () =>
    new Response(
      JSON.stringify({
        title: "My video",
        author_name: "me",
        author_url: "https://www.tiktok.com/@me",
        thumbnail_url: "https://p16.example.com/t.jpg",
        html: '<blockquote><iframe src="https://www.tiktok.com/embed/v2/123"></iframe></blockquote>',
      }),
      { status: 200, headers: { "content-type": "application/json" } },
    );
  const res = await handleApi(
    analyzeRequest({ url: "https://www.tiktok.com/@me/video/123", rightsConfirmed: true }),
    fakeFetch,
  );
  const data = await res.json();
  assert.equal(data.preview.type, "embed");
  assert.equal(data.preview.embedUrl, "https://www.tiktok.com/embed/v2/123");
  assert.equal(data.preview.author, "me");
  assert.equal(data.formats.length, 0);
  assert.ok(data.requiredIntegration.length > 0);
});

test("analyze rejects non-allowlisted embed hosts from oEmbed HTML", async () => {
  const fakeFetch = async () =>
    new Response(
      JSON.stringify({
        title: "x",
        author_name: "me",
        html: '<iframe src="https://evil.example.com/embed/1"></iframe>',
      }),
      { status: 200, headers: { "content-type": "application/json" } },
    );
  const res = await handleApi(
    analyzeRequest({ url: "https://www.youtube.com/watch?v=abc123", rightsConfirmed: true }),
    fakeFetch,
  );
  const data = await res.json();
  assert.equal(data.preview.embedUrl, "https://www.youtube-nocookie.com/embed/abc123"); // evil host rejected, official fallback used
});

test("analyze Instagram explains required Meta integration, fetches nothing", async () => {
  const res = await handleApi(
    analyzeRequest({ url: "https://www.instagram.com/reel/ABC123/", rightsConfirmed: true }),
    noFetch,
  );
  const data = await res.json();
  assert.equal(data.status, "download_unavailable");
  assert.equal(data.preview.type, "embed");
  assert.equal(data.formats.length, 0);
  assert.match(data.requiredIntegration, /Meta/);
});

test("download streams confirmed media as attachment", async () => {
  const fakeFetch = async () =>
    new Response("fake-mp4-bytes", {
      status: 200,
      headers: { "content-type": "video/mp4", "content-length": "14" },
    });
  const res = await handleApi(
    new Request(
      `${ORIGIN}/api/download?url=${encodeURIComponent("https://cdn.example.com/my-video.mp4")}`,
      { headers: { referer: `${ORIGIN}/` } },
    ),
    fakeFetch,
  );
  assert.equal(res.status, 200);
  assert.match(res.headers.get("content-disposition"), /attachment; filename="my-video\.mp4"/);
  assert.equal(await res.text(), "fake-mp4-bytes");
});

test("download refuses platform pages, non-media and private hosts", async () => {
  for (const target of [
    "https://www.tiktok.com/@me/video/123",
    "https://127.0.0.1/secret.mp4",
    "https://169.254.169.254/latest/meta-data/",
  ]) {
    const res = await handleApi(
      new Request(`${ORIGIN}/api/download?url=${encodeURIComponent(target)}`),
      noFetch,
    );
    assert.ok(res.status >= 400, target);
  }
  const htmlFetch = async () =>
    new Response("<html></html>", { status: 200, headers: { "content-type": "text/html" } });
  const res = await handleApi(
    new Request(
      `${ORIGIN}/api/download?url=${encodeURIComponent("https://cdn.example.com/fake.mp4")}`,
    ),
    htmlFetch,
  );
  assert.equal(res.status, 422);
});

test("official embed URLs for IG/FB/Pinterest/X/YT/TikTok", () => {
  assert.equal(officialEmbedUrl("instagram", new URL("https://www.instagram.com/reel/ABC123/")), "https://www.instagram.com/reel/ABC123/embed/");
  assert.ok(officialEmbedUrl("facebook", new URL("https://www.facebook.com/watch/?v=123")).startsWith("https://www.facebook.com/plugins/video.php?href="));
  assert.equal(officialEmbedUrl("pinterest", new URL("https://www.pinterest.com/pin/123456/")), "https://assets.pinterest.com/ext/embed.html?id=123456");
  assert.equal(officialEmbedUrl("x", new URL("https://x.com/user/status/123456")), "https://platform.twitter.com/embed/Tweet.html?id=123456");
  assert.equal(officialEmbedUrl("youtube", new URL("https://youtu.be/dQw4w9WgXcQ")), "https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ");
  assert.equal(officialEmbedUrl("tiktok", new URL("https://www.tiktok.com/@me/video/123456")), "https://www.tiktok.com/embed/v2/123456");
  assert.equal(officialEmbedUrl("instagram", new URL("https://www.instagram.com/someuser/")), undefined);
  assert.equal(officialEmbedUrl("instagram", new URL("https://www.instagram.com/someuser/reel/ABC123/")), "https://www.instagram.com/reel/ABC123/embed/");
  assert.equal(officialEmbedUrl("reddit", new URL("https://www.reddit.com/r/videos/comments/abc123/title/")), "https://embed.reddit.com/r/videos/comments/abc123/?embed=true");
  assert.equal(officialEmbedUrl("tiktok", new URL("https://www.tiktok.com/@me/photo/123456")), "https://www.tiktok.com/embed/v2/123456");
});

test("Instagram analyze returns official embed preview, zero formats", async () => {
  const res = await handleApi(
    new Request(`${ORIGIN}/api/analyze`, { method: "POST", headers: { "content-type": "application/json", origin: ORIGIN }, body: JSON.stringify({ url: "https://www.instagram.com/reel/ABC123/", rightsConfirmed: true }) }),
    noFetch,
  );
  const data = await res.json();
  assert.equal(data.preview.type, "embed");
  assert.equal(data.preview.embedUrl, "https://www.instagram.com/reel/ABC123/embed/");
  assert.equal(data.formats.length, 0);
});

test("pin.it short link resolves to Pin and official embed preview", async () => {
  const fakeFetch = async (url) => {
    if (url === "https://pin.it/5B62oXVra") {
      return new Response(null, { status: 308, headers: { location: "https://api.pinterest.com/url_shortener/5B62oXVra/redirect/" } });
    }
    if (url === "https://api.pinterest.com/url_shortener/5B62oXVra/redirect/") {
      return new Response(null, { status: 302, headers: { location: "https://www.pinterest.com/pin/868280003173223910/sent/?invite_code=secret&sender=123" } });
    }
    throw new Error(`unexpected fetch ${url}`);
  };
  const res = await handleApi(
    new Request(`${ORIGIN}/api/analyze`, { method: "POST", headers: { "content-type": "application/json", origin: ORIGIN }, body: JSON.stringify({ url: "https://pin.it/5B62oXVra", rightsConfirmed: true }) }),
    fakeFetch,
  );
  const data = await res.json();
  assert.equal(data.resolvedUrl, "https://www.pinterest.com/pin/868280003173223910/");
  assert.equal(data.preview.type, "embed");
  assert.equal(data.preview.embedUrl, "https://assets.pinterest.com/ext/embed.html?id=868280003173223910");
  assert.equal(data.formats.length, 0);
  assert.ok(!JSON.stringify(data).includes("invite_code"));
});

test("short link redirect off-platform is rejected", async () => {
  const fakeFetch = async () =>
    new Response(null, { status: 302, headers: { location: "https://evil.example.com/pin/123/" } });
  const res = await handleApi(
    new Request(`${ORIGIN}/api/analyze`, { method: "POST", headers: { "content-type": "application/json", origin: ORIGIN }, body: JSON.stringify({ url: "https://pin.it/abc", rightsConfirmed: true }) }),
    fakeFetch,
  );
  const data = await res.json();
  assert.equal(data.preview, null);
  assert.equal(data.resolvedUrl, undefined);
});
