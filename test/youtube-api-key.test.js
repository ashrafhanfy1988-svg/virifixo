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

test("YouTube API key is sent only in X-Goog-Api-Key and redirects are rejected", async () => {
  const port = await freePort();
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), "virifixo-api-key-"));
  const preload = path.join(dir, "mock-fetch.cjs");
  const capture = path.join(dir, "upstream.json");
  await fs.writeFile(preload, `
global.fetch = async (url, options = {}) => {
  require("node:fs").writeFileSync(process.env.VIRIFIXO_CAPTURE, JSON.stringify({
    url: String(url),
    headers: options.headers || {},
    redirect: options.redirect
  }));
  return new Response(JSON.stringify({ items: [{
    id: "dQw4w9WgXcQ",
    snippet: { title: "Mock video", channelTitle: "Mock channel", channelId: "UC123" },
    statistics: { viewCount: "1" },
    contentDetails: { duration: "PT1M" }
  }] }), { status: 200, headers: { "content-type": "application/json" } });
};
`);

  const child = spawn(process.execPath, ["server.js"], {
    cwd: process.cwd(),
    env: {
      ...process.env,
      PORT: String(port),
      YOUTUBE_API_KEY: "test-key-never-log",
      NODE_OPTIONS: "--require " + preload,
      VIRIFIXO_CAPTURE: capture
    },
    stdio: ["ignore", "pipe", "pipe"]
  });
  let logs = "";
  child.stdout.on("data", chunk => logs += chunk.toString());
  child.stderr.on("data", chunk => logs += chunk.toString());
  const base = "http://127.0.0.1:" + port;

  try {
    let ready = false;
    for (let attempt = 0; attempt < 60; attempt++) {
      if (child.exitCode !== null) throw new Error("API exited early: " + logs);
      try {
        const response = await fetch(base + "/");
        if (response.ok) { ready = true; break; }
      } catch {}
      await new Promise(resolve => setTimeout(resolve, 150));
    }
    assert.equal(ready, true, "API should start");
    const response = await fetch(base + "/api/verify", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ type: "video", url: "https://www.youtube.com/watch?v=dQw4w9WgXcQ" })
    });
    assert.equal(response.status, 200);
    const upstream = JSON.parse(await fs.readFile(capture, "utf8"));
    const upstreamUrl = new URL(upstream.url);
    assert.equal(upstreamUrl.searchParams.has("key"), false, "API key must not appear in URL");
    assert.equal(upstream.headers["X-Goog-Api-Key"], "test-key-never-log");
    assert.equal(upstream.redirect, "error", "redirects must be rejected");
    assert.doesNotMatch(logs, /test-key-never-log/);
  } finally {
    child.kill("SIGTERM");
    await new Promise(resolve => {
      if (child.exitCode !== null) return resolve();
      const timer = setTimeout(() => { child.kill("SIGKILL"); resolve(); }, 2000);
      child.once("exit", () => { clearTimeout(timer); resolve(); });
    });
    await fs.rm(dir, { recursive: true, force: true });
  }
});
