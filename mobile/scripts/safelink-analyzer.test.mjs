"use strict";
import test from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const { analyzeSafeLink } = require("../../safelink-analyzer");

test("accepts a normal HTTPS URL without claiming it is safe", () => {
  const result = analyzeSafeLink("https://example.com/path");
  assert.equal(result.ok, true);
  assert.equal(result.risk, "low");
  assert.match(result.recommendation, /does not prove/i);
  assert.ok(result.not_checked.includes("destination reputation"));
});

test("flags plain HTTP and a URL shortener", () => {
  const result = analyzeSafeLink("http://bit.ly/abc123");
  assert.ok(result.findings.some(item => item.code === "unencrypted_http"));
  assert.ok(result.findings.some(item => item.code === "url_shortener"));
  assert.equal(result.risk, "elevated");
});

test("flags private IP destinations without making a network request", () => {
  const result = analyzeSafeLink("http://192.168.1.20/admin");
  assert.ok(result.findings.some(item => item.code === "private_or_local_ip"));
  assert.equal(result.risk, "high");
});

test("flags internationalized and punycode hostnames", () => {
  const unicode = analyzeSafeLink("https://пример.рф");
  assert.ok(unicode.findings.some(item => item.code === "internationalized_domain"));
  const punycode = analyzeSafeLink("https://xn--e1afmkfd.xn--p1ai");
  assert.ok(punycode.findings.some(item => item.code === "punycode_hostname"));
});

test("rejects credentials, non-web schemes, malformed and oversized input", () => {
  for (const value of [
    "https://user:pass@example.com",
    "javascript:alert(1)",
    "not a URL",
    "https://example.com/" + "a".repeat(2050)
  ]) assert.throws(() => analyzeSafeLink(value), { status: 400 });
});

test("flags localhost and unusual ports", () => {
  const result = analyzeSafeLink("http://localhost:8080/test");
  assert.ok(result.findings.some(item => item.code === "local_hostname"));
  assert.ok(result.findings.some(item => item.code === "nonstandard_port"));
});
