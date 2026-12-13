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
      ...process.env, PORT: String(port), YOUTUBE_API_KEY: "integration-test-key",
      NODE_OPTIONS: [process.env.NODE_OPTIONS, "--require=" + mockPath].filter(Boolean).join(" ")
    },
    stdio: ["ignore", "pipe", "pipe"]
  });
  let output = "";
  child.stdout.on("data", chunk => { output += chunk.toString(); });
  child.stderr.on("data", chunk => { output += chunk.toString(); });
  const base = "http://127.0.0.1:" + port;
  for (let attempt = 0; attempt < 100; attempt++) {
    if (child.exitCode !== null) throw new Error("Test server exited early. " + output);
    try {
      const response = await fetch(base + "/health");
      if (response.status === 200) return {
        base,
        close: async () => {
          if (child.exitCode === null && child.signalCode === null) {
            child.kill("SIGTERM");
            await new Promise(resolve => child.once("exit", resolve));
          }
        }
      };
    } catch { /* wait for local listener */ }
    await new Promise(resolve => setTimeout(resolve, 50));
  }
  child.kill("SIGTERM");
  throw new Error("Test server did not become ready. " + output);
}

function analyze(base, url, ip) {
  return fetch(base + "/api/safelink/analyze", {
    method: "POST",
    headers: { "Content-Type": "application/json", "X-Forwarded-For": ip },
    body: JSON.stringify({ url })
  });
}

test("SafeLink API returns cautious local analysis and enforces the API request limit", async t => {
  const server = await startServer();
  t.after(server.close);

  await t.test("analyzes URL without making outbound requests", async () => {
    const response = await analyze(server.base, "https://bit.ly/example", "203.0.113.201");
    const body = await response.json();
    assert.equal(response.status, 200);
    assert.equal(body.ok, true);
    assert.equal(body.verdict, "CAUTION");
    assert.equal(body.redirectStatus, "NOT_CHECKED");
    assert.equal(body.reputationStatus, "NOT_CONNECTED");
  });

  await t.test("rejects local destinations", async () => {
    const response = await analyze(server.base, "http://127.0.0.1/admin", "203.0.113.202");
    const body = await response.json();
    assert.equal(response.status, 400);
    assert.equal(body.blocked, true);
  });

  await t.test("rejects invalid request bodies", async () => {
    const response = await fetch(server.base + "/api/safelink/analyze", {
      method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify([])
    });
    assert.equal(response.status, 400);
  });

  await t.test("limits a client to 30 requests in the shared 15-minute API window", async () => {
    const responses = await Promise.all(Array.from({ length: 31 }, () =>
      analyze(server.base, "https://example.com/", "203.0.113.203")
    ));
    const accepted = responses.filter(r => r.status === 200).length;
    const limited = responses.filter(r => r.status === 429);
    assert.equal(accepted + limited.length, 31);
    assert.ok(limited.length >= 1, "the socket-peer budget must eventually reject excess requests");
    assert.ok(Number(limited[0].headers.get("retry-after")) >= 1);
  });
});
