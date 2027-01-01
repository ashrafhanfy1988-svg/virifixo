"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");
const { once } = require("node:events");
const app = require("../server");

let server;
let baseUrl;
const nativeFetch = global.fetch;

test("SafeLink API test server", { concurrency: false }, async (t) => {
  await t.test("starts an isolated local test server", async () => {
    server = app.listen(0, "127.0.0.1");
    await once(server, "listening");
    baseUrl = "http://127.0.0.1:" + server.address().port;
    assert.ok(baseUrl.includes("127.0.0.1:"));
  });

  await t.test("requires explicit consent before contacting PhishTank", async () => {
    let upstreamCalled = false;
    global.fetch = async () => { upstreamCalled = true; throw new Error("must not call upstream"); };
    try {
      const response = await nativeFetch(baseUrl + "/api/safelink", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: "https://example.com" })
      });
      const data = await response.json();
      assert.equal(response.status, 400);
      assert.equal(data.status, "NOT_CHECKED");
      assert.equal(upstreamCalled, false);
    } finally {
      global.fetch = nativeFetch;
    }
  });

  await t.test("rejects non-web schemes without an upstream request", async () => {
    let upstreamCalled = false;
    global.fetch = async () => { upstreamCalled = true; throw new Error("must not call upstream"); };
    try {
      const response = await nativeFetch(baseUrl + "/api/safelink", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: "file:///etc/passwd", consent: true })
      });
      const data = await response.json();
      assert.equal(response.status, 400);
      assert.equal(data.status, "NOT_CHECKED");
      assert.equal(upstreamCalled, false);
    } finally {
      global.fetch = nativeFetch;
    }
  });

  await t.test("reports a verified PhishTank match as confirmed phishing", async () => {
    let requestedUrl = "";
    let postedUrl = "";
    global.fetch = async (url, options) => {
      requestedUrl = String(url);
      postedUrl = new URLSearchParams(options.body).get("url");
      return new Response(JSON.stringify({
        meta: { status_code: 200 },
        results: {
          in_database: true,
          verified: "y",
          valid: "y",
          verified_at: "2026-12-31T10:00:00+00:00",
          phish_detail_page: "/phish_detail.php?phish_id=123"
        }
      }), { status: 200, headers: { "Content-Type": "application/json" } });
    };
    try {
      const response = await nativeFetch(baseUrl + "/api/safelink", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: "https://example.com/login", consent: true })
      });
      const data = await response.json();
      assert.equal(response.status, 200);
      assert.equal(requestedUrl, "https://checkurl.phishtank.com/checkurl/");
      assert.equal(postedUrl, "https://example.com/login");
      assert.equal(data.status, "PHISH_CONFIRMED");
      assert.equal(data.verified, true);
      assert.equal(data.valid, true);
      assert.equal(data.verifiedAt, "2026-12-31T10:00:00+00:00");
      assert.match(data.detailUrl, /^https:\/\/phishtank\.org\//);
      assert.match(data.disclaimer, /does not prove/i);
    } finally {
      global.fetch = nativeFetch;
    }
  });

  await t.test("labels a verified but currently inactive PhishTank record as inactive, not active phishing", async () => {
    global.fetch = async () => new Response(JSON.stringify({
      meta: { status_code: 200 },
      results: { in_database: true, verified: "y", valid: "n", verified_at: "2026-12-30T10:00:00+00:00" }
    }), { status: 200, headers: { "Content-Type": "application/json" } });
    try {
      const response = await nativeFetch(baseUrl + "/api/safelink", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: "https://example.org/old-phish", consent: true })
      });
      const data = await response.json();
      assert.equal(response.status, 200);
      assert.equal(data.status, "PHISH_INACTIVE");
      assert.equal(data.verified, true);
      assert.equal(data.valid, false);
      assert.match(data.message, /غير نشط حالياً/);
    } finally { global.fetch = nativeFetch; }
  });

  await t.test("does not call a verified record active when current validity is missing", async () => {
    global.fetch = async () => new Response(JSON.stringify({
      meta: { status_code: 200 }, results: { in_database: true, verified: "y" }
    }), { status: 200, headers: { "Content-Type": "application/json" } });
    try {
      const response = await nativeFetch(baseUrl + "/api/safelink", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: "https://example.org/unknown-status", consent: true })
      });
      const data = await response.json();
      assert.equal(response.status, 200);
      assert.equal(data.status, "PHISH_STATUS_UNKNOWN");
      assert.equal(data.valid, null);
    } finally { global.fetch = nativeFetch; }
  });

  await t.test("does not treat an unverified database match as confirmed phishing", async () => {
    global.fetch = async () => new Response(JSON.stringify({
      meta: { status_code: 200 },
      results: { in_database: true, verified: "n", valid: "n", phish_detail_page: null }
    }), { status: 200, headers: { "Content-Type": "application/json" } });
    try {
      const response = await nativeFetch(baseUrl + "/api/safelink", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: "https://example.org/account", consent: true })
      });
      const data = await response.json();
      assert.equal(response.status, 200);
      assert.equal(data.status, "MATCH_UNVERIFIED");
      assert.equal(data.verified, false);
    } finally {
      global.fetch = nativeFetch;
    }
  });

  await t.test("labels a database no-match as no-match, never as safe", async () => {
    global.fetch = async () => new Response(JSON.stringify({
      meta: { status_code: 200 },
      results: { in_database: false, verified: false }
    }), { status: 200, headers: { "Content-Type": "application/json" } });
    try {
      const response = await nativeFetch(baseUrl + "/api/safelink", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: "https://example.net/", consent: true })
      });
      const data = await response.json();
      assert.equal(response.status, 200);
      assert.equal(data.status, "NO_MATCH");
      assert.doesNotMatch(data.message, /safe|آمن/i);
      assert.match(data.disclaimer, /does not prove/i);
    } finally {
      global.fetch = nativeFetch;
    }
  });

  await t.test("returns NOT_CHECKED when PhishTank is unavailable", async () => {
    global.fetch = async () => { throw new Error("simulated upstream outage"); };
    try {
      const response = await nativeFetch(baseUrl + "/api/safelink", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: "https://example.net/", consent: true })
      });
      const data = await response.json();
      assert.equal(response.status, 502);
      assert.equal(data.status, "NOT_CHECKED");
    } finally {
      global.fetch = nativeFetch;
    }
  });

  await t.test("preview inline JavaScript parses without executing", () => {
    const html = fs.readFileSync("public/index.html", "utf8");
    const inlineScripts = [...html.matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/gi)]
      .map(match => match[1])
      .filter(source => source.trim().length > 0);
    assert.ok(inlineScripts.length > 0, "expected at least one inline script");
    for (const source of inlineScripts) new vm.Script(source);
  });

  await t.test("web and Android local SafeLink analyzers parse without executing", () => {
    const webSource = fs.readFileSync("public/safelink-analyzer.js", "utf8");
    const androidSource = fs.readFileSync("mobile/www/safelink-analyzer.js", "utf8");
    new vm.Script(webSource);
    new vm.Script(androidSource);
  });
});

test.after(async () => {
  global.fetch = nativeFetch;
  if (server) await new Promise((resolve, reject) => server.close(error => error ? reject(error) : resolve()));
});
