"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const express = require("express");
const { createVerifyRateLimiter } = require("../lib/verify-rate-limit");

test("Express trust-proxy configuration rate-limits by forwarded client IP", async t => {
  const app = express();
  app.set("trust proxy", 1);
  app.use(createVerifyRateLimiter({ limit: 1, windowMs: 60_000 }));
  app.post("/api/verify", (req, res) => res.json({ ok: true, clientIp: req.ip }));

  const server = app.listen(0, "127.0.0.1");
  await new Promise((resolve, reject) => {
    server.once("listening", resolve);
    server.once("error", reject);
  });
  t.after(() => new Promise(resolve => server.close(resolve)));

  const baseUrl = "http://127.0.0.1:" + server.address().port;
  const request = (ip) => fetch(baseUrl + "/api/verify", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-Forwarded-For": ip
    },
    body: "{}"
  });

  const firstClientRequest = await request("198.51.100.10");
  assert.equal(firstClientRequest.status, 200);
  assert.equal((await firstClientRequest.json()).clientIp, "198.51.100.10");

  const repeatedClientRequest = await request("198.51.100.10");
  assert.equal(repeatedClientRequest.status, 429,
    "the same forwarded client IP must share its rate-limit bucket");

  const secondClientRequest = await request("198.51.100.11");
  assert.equal(secondClientRequest.status, 200,
    "a different forwarded client IP must receive an independent bucket");
  assert.equal((await secondClientRequest.json()).clientIp, "198.51.100.11");
});
