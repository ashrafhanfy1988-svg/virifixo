import test from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const { analyzeSafeLink, isPrivateHost } = require("../../safelink");

test("rejects malformed, non-web, credential-bearing, and local/private destinations", () => {
  for (const value of ["not a url", "javascript:alert(1)", "https://user:pass@example.com/", "http://127.0.0.1/", "http://192.168.1.2/", "http://10.0.0.2/"]) {
    assert.throws(() => analyzeSafeLink(value), { status: 400 });
  }
  assert.equal(isPrivateHost("172.16.0.1"), true);
  assert.equal(isPrivateHost("172.32.0.1"), false);
  assert.equal(isPrivateHost("169.254.169.254"), true);
  assert.equal(isPrivateHost("::1"), true);
  assert.equal(isPrivateHost("fc00::1"), true);
  assert.equal(isPrivateHost("::ffff:127.0.0.1"), true);
  assert.equal(isPrivateHost("::ffff:7f00:1"), true);
  assert.equal(isPrivateHost("8.8.8.8"), false);
});

test("returns limited review indicators without contacting the destination", () => {
  const result = analyzeSafeLink("http://paypa1.example/login");
  assert.equal(result.ok, true);
  assert.equal(result.verdict, "REVIEW");
  assert.ok(result.flags.some(flag => flag.code === "HTTP_NOT_ENCRYPTED"));
  assert.ok(result.flags.some(flag => flag.code === "SENSITIVE_LANGUAGE"));
  assert.equal(result.hostname, "paypa1.example");
  assert.ok(result.limitations.some(item => item.includes("not contacted")));
});

test("flags URL shorteners and external redirect parameters without following them", () => {
  const short = analyzeSafeLink("https://bit.ly/example");
  assert.ok(short.flags.some(flag => flag.code === "URL_SHORTENER"));
  const redirect = analyzeSafeLink("https://example.com/go?next=https%3A%2F%2Fother.example%2Flogin");
  assert.ok(redirect.flags.some(flag => flag.code === "EXTERNAL_REDIRECT_PARAMETER"));
});

test("does not disclose query strings or fragments in result fields", () => {
  const result = analyzeSafeLink("https://example.com/path?token=secret-value#session=another-secret");
  assert.equal(JSON.stringify(result).includes("secret-value"), false);
  assert.equal(JSON.stringify(result).includes("another-secret"), false);
});

test("enforces the 2048-character input limit", () => {
  assert.throws(() => analyzeSafeLink("https://example.com/" + "a".repeat(2050)), { status: 400 });
});
