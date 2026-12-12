"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const { createVerifyRateLimiter } = require("../lib/verify-rate-limit");

function responseRecorder() {
  return {
    headers: {},
    statusCode: 200,
    body: null,
    setHeader(name, value) { this.headers[name] = value; },
    status(code) { this.statusCode = code; return this; },
    json(value) { this.body = value; return this; }
  };
}

test("allows requests up to the configured limit and blocks the next request", () => {
  const limiter = createVerifyRateLimiter({ limit: 2, windowMs: 60_000, now: () => 1_000 });
  let passed = 0;

  for (let i = 0; i < 2; i++) {
    const res = responseRecorder();
    limiter({ ip: "192.0.2.1" }, res, () => { passed++; });
    assert.equal(res.statusCode, 200);
    assert.equal(res.headers["RateLimit-Remaining"], String(1 - i));
  }

  const blocked = responseRecorder();
  limiter({ ip: "192.0.2.1" }, blocked, () => { passed++; });
  assert.equal(passed, 2);
  assert.equal(blocked.statusCode, 429);
  assert.equal(blocked.headers["Retry-After"], "60");
  assert.equal(blocked.body.ok, false);
});

test("resets a client's counter after the time window", () => {
  let clock = 10_000;
  const limiter = createVerifyRateLimiter({ limit: 1, windowMs: 1_000, now: () => clock });
  const first = responseRecorder();
  limiter({ ip: "192.0.2.2" }, first, () => {});
  const blocked = responseRecorder();
  limiter({ ip: "192.0.2.2" }, blocked, () => {});
  assert.equal(blocked.statusCode, 429);

  clock += 1_000;
  const afterReset = responseRecorder();
  let passed = false;
  limiter({ ip: "192.0.2.2" }, afterReset, () => { passed = true; });
  assert.equal(passed, true);
  assert.equal(afterReset.headers["RateLimit-Remaining"], "0");
});

test("keeps the in-memory bucket map within its configured cap", () => {
  const buckets = new Map();
  const limiter = createVerifyRateLimiter({
    limit: 10,
    windowMs: 60_000,
    maxBuckets: 2,
    now: () => 1_000,
    buckets
  });

  for (const ip of ["192.0.2.10", "192.0.2.11"]) {
    const res = responseRecorder();
    limiter({ socket: { remoteAddress: ip } }, res, () => {});
    assert.equal(res.statusCode, 200);
  }

  const refused = responseRecorder();
  limiter({ socket: { remoteAddress: "192.0.2.12" } }, refused, () => {});
  assert.equal(refused.statusCode, 503);
  assert.equal(refused.headers["Retry-After"], "60");
  assert.equal(buckets.size, 2);
  assert.equal(buckets.has("192.0.2.10"), true, "active client bucket must not be evicted");
  assert.equal(buckets.has("192.0.2.11"), true, "active client bucket must not be evicted");
});


test("removes expired buckets at capacity and ignores untrusted forwarding headers", () => {
  const buckets = new Map([
    ["expired-client", { count: 1, resetAt: 999 }],
    ["active-client", { count: 1, resetAt: 5_000 }]
  ]);
  const limiter = createVerifyRateLimiter({
    limit: 2,
    windowMs: 60_000,
    maxBuckets: 2,
    now: () => 1_000,
    buckets
  });
  const res = responseRecorder();
  let passed = false;

  limiter({
    headers: {
      "cf-connecting-ip": "198.51.100.200",
      "x-forwarded-for": "198.51.100.201"
    },
    socket: { remoteAddress: "192.0.2.30" }
  }, res, () => { passed = true; });

  assert.equal(passed, true);
  assert.equal(buckets.has("expired-client"), false, "expired buckets should be reclaimed");
  assert.equal(buckets.has("active-client"), true, "active buckets must be retained");
  assert.equal(buckets.has("192.0.2.30"), true,
    "the socket peer address must identify the bucket");
  assert.equal(buckets.has("198.51.100.200"), false,
    "CF-Connecting-IP must not be trusted without an authenticated origin path");
  assert.equal(buckets.has("198.51.100.201"), false,
    "X-Forwarded-For must not select the bucket");
});
