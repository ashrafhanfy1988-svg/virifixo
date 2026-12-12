"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const express = require("express");
const { createVerifyRateLimiter } = require("../lib/verify-rate-limit");

test("simulated Render Cloudflare client-IP header separates buckets without trusting X-Forwarded-For", async t => {
  const app = express();
  // Intentionally leave Express trust proxy disabled. Render's public ingress
  // is expected to supply the CF-Connecting-IP header. This test simulates that input.
  app.use(createVerifyRateLimiter({ limit: 1, windowMs: 60_000 }));
  app.post("/api/verify", (req, res) => res.json({ ok: true }));

  const server = app.listen(0, "127.0.0.1");
  await new Promise((resolve, reject) => {
    server.once("listening", resolve);
    server.once("error", reject);
  });
  t.after(() => new Promise(resolve => server.close(resolve)));

  const baseUrl = "http://127.0.0.1:" + server.address().port;
  const request = (ip, extraHeaders = {}) => fetch(baseUrl + "/api/verify", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "CF-Connecting-IP": ip,
      ...extraHeaders
    },
    body: "{}"
  });

  assert.equal((await request("198.51.100.10")).status, 200);
  assert.equal((await request("198.51.100.10")).status, 429,
    "the same Cloudflare client IP must share its rate-limit bucket");
  assert.equal((await request("198.51.100.11")).status, 200,
    "a different Cloudflare client IP must receive an independent bucket");
});

test("does not let an untrusted X-Forwarded-For header choose the rate-limit bucket", async t => {
  const app = express();
  app.use(createVerifyRateLimiter({ limit: 1, windowMs: 60_000 }));
  app.post("/api/verify", (req, res) => res.json({ ok: true }));

  const server = app.listen(0, "127.0.0.1");
  await new Promise((resolve, reject) => {
    server.once("listening", resolve);
    server.once("error", reject);
  });
  t.after(() => new Promise(resolve => server.close(resolve)));

  const url = "http://127.0.0.1:" + server.address().port + "/api/verify";
  const request = spoofedIp => fetch(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-Forwarded-For": spoofedIp
    },
    body: "{}"
  });

  assert.equal((await request("198.51.100.20")).status, 200);
  assert.equal((await request("198.51.100.21")).status, 429,
    "different untrusted forwarded values must not bypass the socket-IP bucket");
});
