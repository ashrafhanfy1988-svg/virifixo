"use strict";

const { test } = require("node:test");
const assert = require("node:assert/strict");
const { spawn } = require("node:child_process");
const net = require("node:net");
const fs = require("node:fs/promises");
const os = require("node:os");
const path = require("node:path");

async function freePort() {
  return await new Promise((resolve, reject) => {
    const server = net.createServer();
    server.once("error", reject);
    server.listen(0, "127.0.0.1", () => {
      const port = server.address().port;
      server.close(error => error ? reject(error) : resolve(port));
    });
  });
}

test("Web Risk route requires consent and sends only normalized URL with server-side key", async t => {
  const port = await freePort();
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), "virifixo-webrisk-route-"));
  const preload = path.join(dir, "mock-webrisk.cjs");
  const capture = path.join(dir, "capture.json");
  const preloadSource = [
    'const fs = require("node:fs");',
    'global.fetch = async (url, options = {}) => {',
    '  fs.writeFileSync(process.env.VIRIFIXO_WEBRISK_CAPTURE, JSON.stringify({ url: String(url), headers: options.headers || {}, redirect: options.redirect }));',
    '  return new Response(JSON.stringify({ threat: { threatTypes: ["MALWARE"], expireTime: "2026-12-19T09:00:00Z" } }), { status: 200, headers: { "content-type": "application/json" } });',
    '};'
  ].join("\n");
  await fs.writeFile(preload, preloadSource);
  const child = spawn(process.execPath, ["server.js"], {
    cwd: process.cwd(),
    env: {
      ...process.env,
      PORT: String(port),
      YOUTUBE_API_KEY: "test-youtube-key",
      GOOGLE_WEBRISK_API_KEY: "test-webrisk-key",
      NODE_OPTIONS: "--require " + preload,
      VIRIFIXO_WEBRISK_CAPTURE: capture
    },
    stdio: ["ignore", "pipe", "pipe"]
  });
  let logs = "";
  child.stdout.on("data", chunk => logs += chunk.toString());
  child.stderr.on("data", chunk => logs += chunk.toString());
  const base = "http://127.0.0.1:" + port;

  t.after(async () => {
    if (child.exitCode === null) {
      child.kill("SIGTERM");
      await new Promise(resolve => {
        if (child.exitCode !== null) return resolve();
        const timer = setTimeout(() => { child.kill("SIGKILL"); resolve(); }, 2000);
        child.once("exit", () => { clearTimeout(timer); resolve(); });
      });
    }
    await fs.rm(dir, { recursive: true, force: true });
  });

  let ready = false;
  for (let attempt = 0; attempt < 60; attempt++) {
    if (child.exitCode !== null) throw new Error("API exited early: " + logs);
    try {
      const response = await fetch(base + "/");
      if (response.ok) { ready = true; break; }
    } catch {}
    await new Promise(resolve => setTimeout(resolve, 100));
  }
  assert.equal(ready, true, "API should start");

  const denied = await fetch(base + "/api/safelink/check", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ url: "https://example.com/path?token=private#fragment", consent: false })
  });
  assert.equal(denied.status, 400);
  assert.equal((await denied.json()).code, "consent_required");
  await assert.rejects(fs.access(capture), "no provider call should happen without consent");

  const response = await fetch(base + "/api/safelink/check", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ url: "https://example.com/path?token=private#fragment", consent: true })
  });
  assert.equal(response.status, 200);
  const body = await response.json();
  assert.equal(body.status, "WARNING");
  assert.equal(body.provider, "Google Web Risk Lookup API");
  assert.equal(body.checkedUrl, "https://example.com/path");
  assert.equal(body.queryRemoved, true);
  assert.equal(body.fragmentRemoved, true);
  assert.equal("threatTypes" in body, false, "raw provider threat categories must not be redistributed");
  assert.equal("cacheExpiresAt" in body, false);

  const upstream = JSON.parse(await fs.readFile(capture, "utf8"));
  const upstreamUrl = new URL(upstream.url);
  assert.equal(upstreamUrl.origin, "https://webrisk.googleapis.com");
  assert.equal(upstreamUrl.searchParams.get("uri"), "https://example.com/path");
  assert.equal(upstreamUrl.searchParams.has("key"), false);
  assert.deepEqual(upstreamUrl.searchParams.getAll("threatTypes"), ["MALWARE", "SOCIAL_ENGINEERING", "UNWANTED_SOFTWARE"]);
  assert.equal(upstream.headers["X-Goog-Api-Key"], "test-webrisk-key");
  assert.equal(upstream.redirect, "error");
  assert.doesNotMatch(JSON.stringify(upstream) + JSON.stringify(body) + logs, /test-webrisk-key|token=private|#fragment/);
});
