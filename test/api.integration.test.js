"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const http = require("node:http");

process.env.YOUTUBE_API_KEY = "test-key-only";
const app = require("../server");
let server;
let base;
const originalFetch = global.fetch;

function request(method, path, body, origin) {
  return new Promise((resolve, reject) => {
    const data = body === undefined ? null : Buffer.from(JSON.stringify(body));
    const req = http.request(base + path, {
      method,
      headers: {
        ...(data ? { "content-type": "application/json", "content-length": data.length } : {}),
        ...(origin ? { origin } : {})
      }
    }, res => {
      let raw = "";
      res.setEncoding("utf8");
      res.on("data", chunk => raw += chunk);
      res.on("end", () => {
        let json;
        try { json = raw ? JSON.parse(raw) : null; } catch { json = raw; }
        resolve({ status: res.statusCode, headers: res.headers, body: json });
      });
    });
    req.on("error", reject);
    if (data) req.write(data);
    req.end();
  });
}

test.before(async () => {
  server = app.listen(0, "127.0.0.1");
  await new Promise(resolve => server.once("listening", resolve));
  base = "http://127.0.0.1:" + server.address().port;
});

test.after(async () => {
  global.fetch = originalFetch;
  if (server) await new Promise((resolve, reject) => server.close(err => err ? reject(err) : resolve()));
});


test("returns a controlled JSON error for malformed request bodies", async () => {
  const r = await new Promise((resolve, reject) => {
    const req = http.request(base + "/api/verify", {
      method: "POST",
      headers: { "content-type": "application/json" }
    }, res => {
      let raw = "";
      res.setEncoding("utf8");
      res.on("data", chunk => raw += chunk);
      res.on("end", () => {
        let body;
        try { body = JSON.parse(raw); } catch { body = raw; }
        resolve({ status: res.statusCode, body });
      });
    });
    req.on("error", reject);
    req.end("{not-json");
  });
  assert.equal(r.status, 400);
  assert.equal(r.body.ok, false);
  assert.match(r.body.error, /صيغة JSON غير صحيحة/);
});

test("returns a structured 404 for unknown API paths", async () => {
  const r = await request("GET", "/missing");
  assert.equal(r.status, 404);
  assert.equal(r.body.ok, false);
  assert.match(r.body.error, /المسار المطلوب غير موجود/);
});

test("health endpoint reports configured API key without exposing it", async () => {
  const r = await request("GET", "/health");
  assert.equal(r.status, 200);
  assert.equal(r.body.ok, true);
  assert.equal(r.body.status, "ready");
  assert.equal(JSON.stringify(r.body).includes("test-key-only"), false);
});

test("rejects invalid request types before calling YouTube", async () => {
  let called = false;
  global.fetch = async () => { called = true; throw Error("unexpected upstream call"); };
  const r = await request("POST", "/api/verify", { type: "playlist", url: "https://youtube.com/watch?v=dQw4w9WgXcQ" });
  assert.equal(r.status, 400);
  assert.equal(r.body.ok, false);
  assert.equal(called, false);
});

test("rejects malformed video URL before calling YouTube", async () => {
  let called = false;
  global.fetch = async () => { called = true; throw Error("unexpected upstream call"); };
  const r = await request("POST", "/api/verify", { type: "video", url: "https://example.com/not-youtube" });
  assert.equal(r.status, 400);
  assert.equal(r.body.ok, false);
  assert.equal(called, false);
});

test("maps YouTube video metadata and duration correctly", async () => {
  let upstreamUrl;
  global.fetch = async url => {
    upstreamUrl = new URL(url);
    return new Response(JSON.stringify({ items: [{
      snippet: { title: "Test video", channelTitle: "Test channel", channelId: "UC123", publishedAt: "2026-01-02T03:04:05Z", thumbnails: { high: { url: "https://img.example/thumb.jpg" } } },
      statistics: { viewCount: "123", likeCount: "7", commentCount: "2" },
      contentDetails: { duration: "PT1H2M3S" }
    }] }), { status: 200, headers: { "content-type": "application/json" } });
  };
  const r = await request("POST", "/api/verify", { type: "video", url: "https://youtu.be/dQw4w9WgXcQ" });
  assert.equal(r.status, 200);
  assert.equal(r.body.videoId, "dQw4w9WgXcQ");
  assert.equal(r.body.title, "Test video");
  assert.equal(r.body.statistics.durationSeconds, 3723);
  assert.equal(r.body.statistics.views, "123");
  assert.equal(r.body.source, "YouTube Data API v3");
  assert.match(r.body.note, /لا تثبت أصالة المحتوى/);
  assert.equal(upstreamUrl.pathname, "/youtube/v3/videos");
  assert.equal(upstreamUrl.searchParams.get("key"), "test-key-only");
});

test("returns 404 when YouTube has no matching public video", async () => {
  global.fetch = async () => new Response(JSON.stringify({ items: [] }), { status: 200 });
  const r = await request("POST", "/api/verify", { type: "video", url: "https://youtu.be/dQw4w9WgXcQ" });
  assert.equal(r.status, 404);
  assert.equal(r.body.ok, false);
});

test("maps channel handle lookup and nullable hidden statistics", async () => {
  let upstreamUrl;
  global.fetch = async url => {
    upstreamUrl = new URL(url);
    return new Response(JSON.stringify({ items: [{
      id: "UC1234567890123456789012",
      snippet: { title: "VIRIFIXO Test Channel", publishedAt: "2020-01-01T00:00:00Z" },
      statistics: { videoCount: "9", viewCount: "900" }
    }] }), { status: 200 });
  };
  const r = await request("POST", "/api/verify", { type: "channel", url: "https://youtube.com/@virifixo" });
  assert.equal(r.status, 200);
  assert.equal(r.body.channelTitle, "VIRIFIXO Test Channel");
  assert.equal(r.body.statistics.subscribers, null);
  assert.equal(r.body.statistics.videoCount, "9");
  assert.equal(upstreamUrl.searchParams.get("forHandle"), "virifixo");
});

test("translates YouTube quota errors into a clear API response", async () => {
  global.fetch = async () => new Response(JSON.stringify({ error: { errors: [{ reason: "quotaExceeded" }], message: "quota" } }), { status: 403 });
  const r = await request("POST", "/api/verify", { type: "video", url: "https://youtu.be/dQw4w9WgXcQ" });
  assert.equal(r.status, 502);
  assert.match(r.body.error, /استنفاد حصة YouTube API/);
});

test("does not expose upstream error details or secrets in responses and logs", async () => {
  let logged = "";
  const originalError = console.error;
  global.fetch = async () => new Response(JSON.stringify({
    error: { errors: [{ reason: "backendError" }], message: "request failed; key=test-key-only" }
  }), { status: 500 });
  console.error = (...args) => { logged += args.join(" "); };
  try {
    const r = await request("POST", "/api/verify", { type: "video", url: "https://youtu.be/dQw4w9WgXcQ" });
    assert.equal(r.status, 500);
    assert.equal(JSON.stringify(r.body).includes("test-key-only"), false);
    assert.equal(logged.includes("test-key-only"), false);
    assert.equal(logged.includes("request failed; key="), false);
  } finally {
    console.error = originalError;
  }
});

test("handles concurrent verification requests without corrupting responses", async () => {
  let calls = 0;
  global.fetch = async () => {
    calls++;
    await new Promise(resolve => setTimeout(resolve, 15));
    return new Response(JSON.stringify({ items: [{
      snippet: { title: "Concurrent test", channelTitle: "Test channel", channelId: "UC123" },
      statistics: { viewCount: "5" },
      contentDetails: { duration: "PT5S" }
    }] }), { status: 200 });
  };
  const results = await Promise.all(Array.from({ length: 5 }, () =>
    request("POST", "/api/verify", { type: "video", url: "https://youtu.be/dQw4w9WgXcQ" })
  ));
  assert.equal(calls, 5);
  assert.ok(results.every(r => r.status === 200 && r.body.ok === true));
  assert.ok(results.every(r => r.body.title === "Concurrent test"));
});

test("maps upstream network failures to 502 instead of client errors", async () => {
  global.fetch = async () => { throw new TypeError("fetch failed"); };
  const r = await request("POST", "/api/verify", { type: "video", url: "https://youtu.be/dQw4w9WgXcQ" });
  assert.equal(r.status, 502);
  assert.match(r.body.error, /تعذر الاتصال بواجهة YouTube Data API/);
});

test("maps upstream timeouts to 504", async () => {
  global.fetch = async () => { throw new DOMException("The operation timed out", "TimeoutError"); };
  const r = await request("POST", "/api/verify", { type: "video", url: "https://youtu.be/dQw4w9WgXcQ" });
  assert.equal(r.status, 504);
  assert.match(r.body.error, /انتهت مهلة الاتصال/);
});

test("rejects malformed upstream JSON as a 502 response", async () => {
  global.fetch = async () => new Response("this is not JSON", { status: 200 });
  const r = await request("POST", "/api/verify", { type: "video", url: "https://youtu.be/dQw4w9WgXcQ" });
  assert.equal(r.status, 502);
  assert.match(r.body.error, /استجابة غير صالحة/);
});

test("allows CORS only for the approved public origin", async () => {
  const allowed = await request("OPTIONS", "/api/verify", undefined, "https://ashrafhanfy1988-svg.github.io");
  const denied = await request("OPTIONS", "/api/verify", undefined, "https://untrusted.example");
  assert.equal(allowed.status, 204);
  assert.equal(allowed.headers["access-control-allow-origin"], "https://ashrafhanfy1988-svg.github.io");
  assert.equal(denied.status, 403);
});


test("sets baseline security headers on API responses", async () => {
  const r = await request("GET", "/health");
  assert.equal(r.headers["x-content-type-options"], "nosniff");
  assert.equal(r.headers["x-frame-options"], "DENY");
  assert.equal(r.headers["referrer-policy"], "strict-origin-when-cross-origin");
  assert.equal(r.headers["cache-control"], "no-store");
  assert.equal(r.headers["x-powered-by"], undefined);
});

test("rejects request bodies larger than the configured 10KB limit with 413", async () => {
  const payload = JSON.stringify({ type: "video", url: "x".repeat(11000) });
  const r = await new Promise((resolve, reject) => {
    const req = http.request(base + "/api/verify", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "content-length": Buffer.byteLength(payload)
      }
    }, res => {
      let raw = "";
      res.setEncoding("utf8");
      res.on("data", chunk => raw += chunk);
      res.on("end", () => {
        let body;
        try { body = JSON.parse(raw); } catch { body = raw; }
        resolve({ status: res.statusCode, body });
      });
    });
    req.on("error", reject);
    req.end(payload);
  });
  assert.equal(r.status, 413);
  assert.equal(r.body.ok, false);
  assert.match(r.body.error, /10KB/);
});
