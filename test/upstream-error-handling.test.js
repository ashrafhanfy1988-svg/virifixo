"use strict";
const test = require("node:test");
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

async function startMockApi(t, mockFetch) {
  const port = await freePort();
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), "virifixo-upstream-"));
  const preload = path.join(dir, "mock-fetch.cjs");
  await fs.writeFile(preload, "global.fetch = " + mockFetch + ";");
  const child = spawn(process.execPath, ["server.js"], {
    cwd: process.cwd(),
    env: {
      ...process.env,
      PORT: String(port),
      YOUTUBE_API_KEY: "test-key-never-log",
      NODE_OPTIONS: "--require " + preload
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
  return { base, getLogs: () => logs };
}

const requestVideo = base => fetch(base + "/api/verify", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ type: "video", url: "https://www.youtube.com/watch?v=dQw4w9WgXcQ" })
});

test("maps YouTube quota errors to a safe 503 response without leaking upstream details", async t => {
  const mockFetch = "async () => new Response(JSON.stringify({error:{message:'private upstream diagnostic',errors:[{reason:'quotaExceeded'}]}}), {status:403,headers:{'content-type':'application/json'}})";
  const api = await startMockApi(t, mockFetch);
  const response = await requestVideo(api.base);
  const body = await response.text();
  assert.equal(response.status, 503);
  assert.match(body, /استنفاد حصة YouTube API/);
  assert.doesNotMatch(body, /private upstream diagnostic/);
  assert.doesNotMatch(api.getLogs(), /private upstream diagnostic/);
});

test("maps upstream connection failures to a safe 502 response", async t => {
  const mockFetch = "async () => { throw new Error('private socket diagnostic'); }";
  const api = await startMockApi(t, mockFetch);
  const response = await requestVideo(api.base);
  const body = await response.text();
  assert.equal(response.status, 502);
  assert.match(body, /تعذر الاتصال بخدمة الفحص/);
  assert.doesNotMatch(body, /private socket diagnostic/);
  assert.doesNotMatch(api.getLogs(), /private socket diagnostic/);
});

test("maps YouTube upstream rate-limit errors to a safe 429 response", async t => {
  const mockFetch = "async () => new Response(JSON.stringify({error:{message:'private rate diagnostic',errors:[{reason:'userRateLimitExceeded'}]}}), {status:403,headers:{'content-type':'application/json'}})";
  const api = await startMockApi(t, mockFetch);
  const response = await requestVideo(api.base);
  const body = await response.text();
  assert.equal(response.status, 429);
  assert.match(body, /تجاوز معدل طلبات YouTube API/);
  assert.doesNotMatch(body, /private rate diagnostic/);
  assert.doesNotMatch(api.getLogs(), /private rate diagnostic/);
});

test("rejects malformed YouTube URLs with 400 without contacting the upstream API", async t => {
  const mockFetch = "async () => { throw new Error('upstream must not be called'); }";
  const api = await startMockApi(t, mockFetch);
  const response = await fetch(api.base + "/api/verify", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ type: "video", url: "https://youtube.com.evil.example/watch?v=dQw4w9WgXcQ" })
  });
  const body = await response.text();
  assert.equal(response.status, 400);
  assert.match(body, /يسمح فقط بروابط YouTube الآمنة/);
  assert.doesNotMatch(api.getLogs(), /upstream must not be called/);
});

test("does not log or return an unrecognized upstream error reason", async t => {
  const mockFetch = "async () => new Response(JSON.stringify({error:{message:'private upstream payload',errors:[{reason:'private-diagnostic-token'}]}}), {status:403,headers:{'content-type':'application/json'}})";
  const api = await startMockApi(t, mockFetch);
  const response = await requestVideo(api.base);
  const body = await response.text();
  assert.equal(response.status, 502);
  assert.match(body, /تعذر إكمال الطلب من YouTube Data API/);
  assert.doesNotMatch(body, /private upstream payload|private-diagnostic-token/);
  assert.doesNotMatch(api.getLogs(), /private upstream payload|private-diagnostic-token/);
});
