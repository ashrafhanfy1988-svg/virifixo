"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const express = require("express");
const { createVerifyRateLimiter } = require("../lib/verify-rate-limit");

test("caller-supplied forwarding headers cannot select or bypass a rate-limit bucket", async t => {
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
  const request = (cfIp, forwardedIp) => fetch(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "CF-Connecting-IP": cfIp,
      "X-Forwarded-For": forwardedIp
    },
    body: "{}"
  });

  assert.equal((await request("198.51.100.10", "203.0.113.10")).status, 200);
  assert.equal((await request("198.51.100.11", "203.0.113.11")).status, 429,
    "changing both caller-supplied forwarding headers must not bypass the socket-peer bucket");
});

test("rate-limits malformed JSON before the body parser handles it", async t => {
  const app = express();
  app.use(createVerifyRateLimiter({ limit: 1, windowMs: 60_000 }));
  app.use(express.json({ limit: "10kb", strict: true }));
  app.post("/api/verify", (_req, res) => res.json({ ok: true }));
  app.use((err, _req, res, _next) => res.status(err.status || 500).json({ ok: false }));

  const server = app.listen(0, "127.0.0.1");
  await new Promise((resolve, reject) => {
    server.once("listening", resolve);
    server.once("error", reject);
  });
  t.after(() => new Promise(resolve => server.close(resolve)));

  const url = "http://127.0.0.1:" + server.address().port + "/api/verify";
  const malformedRequest = () => fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: "{not-json"
  });

  assert.equal((await malformedRequest()).status, 400,
    "the first malformed request reaches the JSON parser");
  const limited = await malformedRequest();
  assert.equal(limited.status, 429,
    "the malformed request must still consume the rate-limit budget");
  assert.equal(limited.headers.get("retry-after"), "60");
});
