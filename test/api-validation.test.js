"use strict";

const { test, before, after } = require("node:test");
const assert = require("node:assert/strict");
const { spawn } = require("node:child_process");

const port = 18000 + Math.floor(Math.random() * 20000);
const base = `http://127.0.0.1:${port}`;
let server;

before(async () => {
  server = spawn(process.execPath, ["server.js"], {
    cwd: process.cwd(),
    env: { ...process.env, PORT: String(port), YOUTUBE_API_KEY: "test-key-not-real", GOOGLE_WEBRISK_API_KEY: "" },
    stdio: ["ignore", "ignore", "pipe"]
  });
  let lastError;
  for (let i = 0; i < 50; i++) {
    if (server.exitCode !== null) throw new Error("VIRIFIXO test server exited before startup");
    try {
      const response = await fetch(`${base}/health`);
      if (response.ok) return;
    } catch (error) { lastError = error; }
    await new Promise(resolve => setTimeout(resolve, 100));
  }
  throw new Error(`VIRIFIXO test server did not become ready: ${lastError || "timeout"}`);
});

after(() => {
  if (server && server.exitCode === null) server.kill("SIGTERM");
});

test("health endpoint reports readiness without exposing the API key", async () => {
  const response = await fetch(`${base}/health`);
  const body = await response.json();
  assert.equal(response.status, 200);
  assert.equal(body.ok, true);
  assert.equal(JSON.stringify(body).includes("test-key-not-real"), false);
});

test("Web Risk lookup requires explicit user consent", async () => {
  const response = await fetch(base + "/api/safelink/check", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ url: "https://example.com/path", consent: false })
  });
  const body = await response.json();
  assert.equal(response.status, 400);
  assert.equal(body.status, "NOT_CHECKED");
  assert.equal(body.code, "consent_required");
});

test("Web Risk lookup stays NOT_CHECKED when no provider key is configured", async () => {
  const response = await fetch(base + "/api/safelink/check", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ url: "https://example.com/path", consent: true })
  });
  const body = await response.json();
  assert.equal(response.status, 503);
  assert.equal(body.status, "NOT_CHECKED");
  assert.equal(body.code, "provider_not_configured");
  assert.equal(body.provider, "Google Web Risk Lookup API");
});

test("Web Risk lookup rejects local hosts before any provider call", async () => {
  const response = await fetch(base + "/api/safelink/check", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ url: "http://localhost/admin", consent: true })
  });
  const body = await response.json();
  assert.equal(response.status, 400);
  assert.equal(body.status, "NOT_CHECKED");
  assert.equal(body.code, "non_public_host");
});
test("security headers are present", async () => {
  const response = await fetch(`${base}/health`);
  assert.equal(response.headers.get("x-content-type-options"), "nosniff");
  assert.equal(response.headers.get("x-frame-options"), "DENY");
  assert.equal(response.headers.get("referrer-policy"), "strict-origin-when-cross-origin");
  assert.equal(response.headers.get("cache-control"), "no-store");
});

test("allowed CORS origin receives allow-origin header", async () => {
  const response = await fetch(`${base}/health`, {
    headers: { Origin: "https://ashrafhanfy1988-svg.github.io" }
  });
  assert.equal(response.headers.get("access-control-allow-origin"), "https://ashrafhanfy1988-svg.github.io");
});

test("unlisted CORS origin is not allowed", async () => {
  const response = await fetch(`${base}/health`, {
    headers: { Origin: "https://attacker.example" }
  });
  assert.equal(response.headers.get("access-control-allow-origin"), null);
});

test("OPTIONS preflight from unlisted origin is rejected", async () => {
  const response = await fetch(`${base}/api/verify`, {
    method: "OPTIONS",
    headers: { Origin: "https://attacker.example", "Access-Control-Request-Method": "POST" }
  });
  assert.equal(response.status, 403);
});

test("invalid verification type is rejected before upstream API access", async () => {
  const response = await fetch(`${base}/api/verify`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ type: "other", url: "https://www.youtube.com/watch?v=abcdefghijk" })
  });
  assert.equal(response.status, 400);
  assert.equal((await response.json()).ok, false);
});

test("non-YouTube and non-HTTPS URLs are rejected", async (t) => {
  for (const url of [
    "https://example.com/watch?v=abcdefghijk",
    "http://www.youtube.com/watch?v=abcdefghijk",
    "https://user:pass@www.youtube.com/watch?v=abcdefghijk",
    "https://www.youtube.com:444/watch?v=abcdefghijk"
  ]) {
    await t.test(url, async () => {
      const response = await fetch(`${base}/api/verify`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type: "video", url })
      });
      assert.equal(response.status, 400);
      assert.equal((await response.json()).ok, false);
    });
  }
});

test("malformed YouTube video ID is rejected", async () => {
  const response = await fetch(`${base}/api/verify`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ type: "video", url: "https://www.youtube.com/watch?v=bad" })
  });
  assert.equal(response.status, 400);
  assert.equal((await response.json()).ok, false);
});

test("oversized JSON request is rejected", async () => {
  const response = await fetch(`${base}/api/verify`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ type: "video", url: "https://www.youtube.com/watch?v=abcdefghijk", extra: "x".repeat(12000) })
  });
  assert.equal(response.status, 413);
});


test("Capacitor localhost origin remains allowed for Android WebView", async () => {
  const response = await fetch(`${base}/health`, {
    headers: { Origin: "https://localhost" }
  });
  assert.equal(response.headers.get("access-control-allow-origin"), "https://localhost");
});
