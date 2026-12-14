"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const { spawn } = require("node:child_process");
const net = require("node:net");
const path = require("node:path");

const repoRoot = path.resolve(__dirname, "..");
const mockPath = path.join(__dirname, "helpers", "mock-youtube.cjs");

async function unusedPort() {
  const listener = net.createServer();
  await new Promise((resolve, reject) => {
    listener.once("error", reject);
    listener.listen(0, "127.0.0.1", resolve);
  });
  const port = listener.address().port;
  await new Promise(resolve => listener.close(resolve));
  return port;
}

async function startServer() {
  const port = await unusedPort();
  const child = spawn(process.execPath, ["server.js"], {
    cwd: repoRoot,
    env: {
      ...process.env,
      PORT: String(port),
      YOUTUBE_API_KEY: "integration-test-key",
      NODE_OPTIONS: [process.env.NODE_OPTIONS, "--require=" + mockPath].filter(Boolean).join(" ")
    },
    stdio: ["ignore", "pipe", "pipe"]
  });

  let output = "";
  child.stdout.on("data", chunk => { output += chunk.toString(); });
  child.stderr.on("data", chunk => { output += chunk.toString(); });
  const base = "http://127.0.0.1:" + port;

  for (let attempt = 0; attempt < 100; attempt++) {
    if (child.exitCode !== null) {
      throw new Error("VIRIFIXO test server exited early. " + output);
    }
    try {
      const response = await fetch(base + "/health");
      if (response.status === 200) {
        return {
          base,
          close: async () => {
            if (child.exitCode === null && child.signalCode === null) {
              child.kill("SIGTERM");
              await new Promise(resolve => child.once("exit", resolve));
            }
          }
        };
      }
    } catch {
      // The child may need a short moment to bind its local port.
    }
    await new Promise(resolve => setTimeout(resolve, 50));
  }

  child.kill("SIGTERM");
  throw new Error("VIRIFIXO test server did not become ready. " + output);
}

async function verify(base, type, url, ip) {
  return fetch(base + "/api/verify", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-Forwarded-For": ip
    },
    body: JSON.stringify({ type, url })
  });
}

test("YouTube API server integration and request limits", async t => {
  const server = await startServer();
  t.after(server.close);
  const { base } = server;

  await t.test("health endpoint reports configured API service", async () => {
    const response = await fetch(base + "/health");
    const body = await response.json();
    assert.equal(response.status, 200);
    assert.equal(body.ok, true);
    assert.equal(body.provider, "YouTube Data API v3");
  });

  await t.test("video URL flows through server to the YouTube API adapter", async () => {
    const response = await verify(base, "video", "https://www.youtube.com/watch?v=abcdefghijk", "203.0.113.11");
    const body = await response.json();
    assert.equal(response.status, 200);
    assert.equal(body.ok, true);
    assert.equal(body.type, "video");
    assert.equal(body.videoId, "abcdefghijk");
    assert.equal(body.title, "VIRIFIXO Integration Test Video");
    assert.equal(body.statistics.durationSeconds, 123);
    assert.equal(body.source, "YouTube Data API v3");
    assert.equal(JSON.stringify(body).includes("integration-test-key"), false);
  });

  await t.test("channel handle flows through server to the YouTube API adapter", async () => {
    const response = await verify(base, "channel", "https://www.youtube.com/@example_handle", "203.0.113.12");
    const body = await response.json();
    assert.equal(response.status, 200);
    assert.equal(body.ok, true);
    assert.equal(body.type, "channel");
    assert.equal(body.channelTitle, "VIRIFIXO Integration Test Channel");
    assert.equal(body.statistics.subscribers, "789");
  });

  await t.test("daily YouTube quota errors are distinguished from local rate limits", async () => {
    const response = await verify(base, "video", "https://www.youtube.com/watch?v=quota000001", "203.0.113.13");
    const body = await response.json();
    assert.equal(response.status, 502);
    assert.equal(body.ok, false);
    assert.match(body.error, /حصة YouTube API اليومية/);
  });

  await t.test("invalid YouTube URLs are rejected before an upstream lookup", async () => {
    const response = await verify(base, "video", "https://example.com/watch?v=abcdefghijk", "203.0.113.14");
    const body = await response.json();
    assert.equal(response.status, 400);
    assert.equal(body.ok, false);
  });

  await t.test("61 concurrent requests from one IP admit 60 and reject one with HTTP 429", async () => {
    const requests = Array.from({ length: 61 }, () =>
      verify(base, "video", "https://www.youtube.com/watch?v=abcdefghijk", "203.0.113.55")
    );
    const responses = await Promise.all(requests);
    const accepted = responses.filter(response => response.status === 200);
    const limited = responses.filter(response => response.status === 429);
    assert.equal(accepted.length, 60);
    assert.equal(limited.length, 1);
    assert.equal(limited[0].headers.get("ratelimit-limit"), "60");
    const limitedBody = await limited[0].json();
    assert.equal(limitedBody.ok, false);
  });
});
