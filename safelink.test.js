"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const { analyzeSafeLink, isPrivateHost } = require("./safelink");

test("accepts a normal HTTPS URL without claiming it is safe", () => {
  const result = analyzeSafeLink("https://example.com/article");
  assert.equal(result.ok, true);
  assert.equal(result.verdict, "NO_OBVIOUS_FLAGS");
  assert.match(result.message, /No obvious indicators/);
  assert.ok(result.limitations.some(item => /does not prove/i.test(item)));
});

test("flags HTTP, shorteners, sensitive wording, and external redirect parameters", () => {
  const result = analyzeSafeLink("http://bit.ly/login?next=https%3A%2F%2Fevil.example");
  const codes = new Set(result.flags.map(flag => flag.code));
  for (const code of ["HTTP_NOT_ENCRYPTED", "URL_SHORTENER", "SENSITIVE_LANGUAGE", "EXTERNAL_REDIRECT_PARAMETER"]) {
    assert.ok(codes.has(code), "expected " + code);
  }
  assert.equal(result.verdict, "HIGH_RISK");
  assert.ok(result.score >= 40);
});

test("rejects non-web protocols, embedded credentials, and private destinations", () => {
  for (const url of [
    "javascript:alert(1)",
    "ftp://example.com/file",
    "https://user:pass@example.com/",
    "http://127.0.0.1/",
    "http://192.168.1.10/",
    "http://[::1]/",
    "http://localhost/"
  ]) {
    assert.throws(() => analyzeSafeLink(url), error => error.status === 400);
  }
});

test("rejects invalid and overlong URL input", () => {
  assert.throws(() => analyzeSafeLink("not a URL"), error => error.status === 400);
  assert.throws(() => analyzeSafeLink("https://example.com/" + "a".repeat(2048)), error => error.status === 400);
  assert.throws(() => analyzeSafeLink(""), error => error.status === 400);
  assert.throws(() => analyzeSafeLink(null), error => error.status === 400);
});

test("private host classifier covers private, loopback, link-local, and mapped IPv4", () => {
  for (const host of ["127.0.0.1", "10.1.2.3", "172.16.0.1", "192.168.0.2", "169.254.1.1", "::1", "::ffff:127.0.0.1"]) {
    assert.equal(isPrivateHost(host), true, host);
  }
  assert.equal(isPrivateHost("8.8.8.8"), false);
});
