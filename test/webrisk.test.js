"use strict";

const { test } = require("node:test");
const assert = require("node:assert/strict");
const { normalizeWebRiskUrl, lookupWebRisk, THREAT_TYPES, createLookupRateLimiter } = require("../lib/webrisk");

test("global rate limiter caps Web Risk lookups per minute and per day", () => {
  let now = 1_000_000;
  const allow = createLookupRateLimiter({ maxPerMinute: 2, maxPerDay: 3, now: () => now });
  assert.equal(allow(), true);
  assert.equal(allow(), true);
  assert.equal(allow(), false);
  now += 60_001;
  assert.equal(allow(), true);
  assert.equal(allow(), false);
});

test("normalizes a public URL and strips query and fragment before provider sharing", () => {
  const result = normalizeWebRiskUrl("https://Example.com/path?q=private-token#section");
  assert.equal(result.url, "https://example.com/path");
  assert.equal(result.hostname, "example.com");
  assert.equal(result.queryRemoved, true);
  assert.equal(result.fragmentRemoved, true);
});

test("keeps a public URL without query or fragment unchanged except canonicalization", () => {
  const result = normalizeWebRiskUrl("http://example.org/a/b");
  assert.equal(result.url, "http://example.org/a/b");
  assert.equal(result.queryRemoved, false);
  assert.equal(result.fragmentRemoved, false);
});

test("rejects unsupported schemes, credentials, ports, IPs, local hosts, and YouTube URLs", async t => {
  const cases = [
    ["javascript:alert(1)", "unsupported_protocol"],
    ["file:///etc/passwd", "unsupported_protocol"],
    ["https://user:pass@example.com/path", "embedded_credentials"],
    ["https://example.com:8443/path", "unsupported_port"],
    ["https://example.com:80/path", "unsupported_port"],
    ["http://example.com:443/path", "unsupported_port"],
    ["https://127.0.0.1/path", "non_public_host"],
    ["https://[::1]/path", "non_public_host"],
    ["http://localhost/path", "non_public_host"],
    ["http://printer.local/path", "non_public_host"],
    ["https://example.test/path", "non_public_host"],
    ["https://www.youtube.com/watch?v=dQw4w9WgXcQ", "youtube_url_not_supported"],
    ["https://youtu.be/dQw4w9WgXcQ", "youtube_url_not_supported"]
  ];
  for (const [url, code] of cases) {
    await t.test(url, () => {
      assert.throws(() => normalizeWebRiskUrl(url), error => error.code === code);
    });
  }
});

test("rejects empty and overlong URLs", () => {
  assert.throws(() => normalizeWebRiskUrl(""), error => error.code === "invalid_url");
  assert.throws(() => normalizeWebRiskUrl("https://example.com/" + "x".repeat(2100)), error => error.code === "invalid_url");
});

test("requires a configured provider key", async () => {
  const normalized = normalizeWebRiskUrl("https://example.com/");
  await assert.rejects(
    lookupWebRisk(normalized, { apiKey: "", fetchImpl: async () => { throw new Error("must not call fetch"); } }),
    error => error.code === "provider_not_configured" && error.status === 503
  );
});

test("sends only the normalized URL and API key in a header; reports a confirmed provider indicator", async () => {
  const normalized = normalizeWebRiskUrl("https://example.com/path?secret=do-not-send#fragment");
  let captured;
  const result = await lookupWebRisk(normalized, {
    apiKey: "test-webrisk-key",
    fetchImpl: async (url, options) => {
      captured = { url: new URL(String(url)), options };
      return new Response(JSON.stringify({
        threat: { threatTypes: ["MALWARE", "SOCIAL_ENGINEERING"], expireTime: "2026-12-19T09:00:00Z" }
      }), { status: 200, headers: { "content-type": "application/json" } });
    }
  });

  assert.equal(captured.url.origin, "https://webrisk.googleapis.com");
  assert.equal(captured.url.pathname, "/v1/uris:search");
  assert.equal(captured.url.searchParams.get("uri"), "https://example.com/path");
  assert.deepEqual(captured.url.searchParams.getAll("threatTypes"), THREAT_TYPES);
  assert.equal(captured.url.searchParams.has("key"), false);
  assert.equal(captured.options.headers["X-Goog-Api-Key"], "test-webrisk-key");
  assert.equal(captured.options.redirect, "error");
  assert.equal(result.status, "WARNING");
  assert.equal(result.status, "WARNING");
  assert.doesNotMatch(JSON.stringify(result), /MALWARE|SOCIAL_ENGINEERING|UNWANTED_SOFTWARE|expireTime/);
  assert.equal(result.queryRemoved, true);
  assert.equal(result.fragmentRemoved, true);
  assert.doesNotMatch(JSON.stringify(result), /test-webrisk-key|secret=do-not-send|#fragment/);
});

test("returns NO_INDICATOR_FOUND rather than SAFE when the provider returns no threat", async () => {
  const normalized = normalizeWebRiskUrl("https://example.com/");
  const result = await lookupWebRisk(normalized, {
    apiKey: "test-key",
    fetchImpl: async () => new Response(JSON.stringify({}), { status: 200 })
  });
  assert.equal(result.status, "NO_INDICATOR_FOUND");
  assert.notEqual(result.status, "SAFE");
  assert.doesNotMatch(JSON.stringify(result), /virus-free/i);
});

test("fails closed on malformed provider threat structures", async () => {
  const normalized = normalizeWebRiskUrl("https://example.com/");
  await assert.rejects(
    lookupWebRisk(normalized, {
      apiKey: "test-key",
      fetchImpl: async () => new Response(JSON.stringify({ threat: { threatTypes: "MALWARE" } }), { status: 200 })
    }),
    error => error.code === "provider_invalid_response" && error.status === 502
  );
});

test("fails closed on an unknown provider threat category", async () => {
  const normalized = normalizeWebRiskUrl("https://example.com/");
  await assert.rejects(
    lookupWebRisk(normalized, {
      apiKey: "test-key",
      fetchImpl: async () => new Response(JSON.stringify({ threat: { threatTypes: ["NEW_UNKNOWN_CATEGORY"] } }), { status: 200 })
    }),
    error => error.code === "provider_invalid_response" && error.status === 502
  );
});

test("does not follow provider redirects", async () => {
  const normalized = normalizeWebRiskUrl("https://example.com/");
  let options;
  await assert.rejects(
    lookupWebRisk(normalized, {
      apiKey: "test-key",
      fetchImpl: async (_url, init) => {
        options = init;
        throw new TypeError("redirect mode error");
      }
    }),
    error => error.code === "provider_connection_error"
  );
  assert.equal(options.redirect, "error");
});

test("maps provider errors to safe statuses without leaking provider details", async t => {
  for (const [status, code] of [[429, "provider_rate_limited"], [403, "provider_auth_error"], [500, "provider_upstream_error"]]) {
    await t.test(String(status), async () => {
      await assert.rejects(
        lookupWebRisk(normalizeWebRiskUrl("https://example.com/"), {
          apiKey: "test-key",
          fetchImpl: async () => new Response(JSON.stringify({ error: { message: "secret upstream details" } }), { status })
        }),
        error => error.code === code && !error.message.includes("secret upstream details")
      );
    });
  }
});
