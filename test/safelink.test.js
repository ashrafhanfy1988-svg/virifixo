"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const { analyzeUrl } = require("../lib/safelink");

test("rejects empty and malformed input", () => {
  assert.equal(analyzeUrl("").ok, false);
  assert.equal(analyzeUrl("not a url").ok, false);
});

test("rejects non-web schemes", () => {
  const result = analyzeUrl("javascript:alert(1)");
  assert.equal(result.ok, false);
});

test("blocks localhost and private IPv4 destinations", () => {
  assert.equal(analyzeUrl("http://localhost/admin").blocked, true);
  assert.equal(analyzeUrl("http://127.0.0.1/").blocked, true);
  assert.equal(analyzeUrl("http://192.168.1.10/").blocked, true);
});

test("blocks IPv6 loopback and IPv4-mapped IPv6 addresses", () => {
  assert.equal(analyzeUrl("http://[::1]/").blocked, true);
  assert.equal(analyzeUrl("http://[::ffff:127.0.0.1]/").blocked, true);
});

test("flags shortened links without following redirects", () => {
  const result = analyzeUrl("https://bit.ly/example");
  assert.equal(result.ok, true);
  assert.equal(result.verdict, "CAUTION");
  assert.equal(result.redirectStatus, "NOT_CHECKED");
  assert.ok(result.flags.some(flag => flag.code === "SHORTENED_URL"));
});

test("flags embedded credentials", () => {
  assert.equal(analyzeUrl("https://user:pass@example.com").ok, false);
});

test("does not claim a clean URL is safe", () => {
  const result = analyzeUrl("https://example.com/path");
  assert.equal(result.verdict, "NO_KNOWN_INDICATORS");
  assert.match(result.message, /لا يثبت/);
  assert.equal(result.reputationStatus, "NOT_CONNECTED");
});

test("flags video lure combined with player update wording", () => {
  const result = analyzeUrl("https://example.com/confidential-video/player-update");
  assert.ok(result.flags.some(flag => flag.code === "VIDEO_PLAYER_UPDATE_LURE"));
});

test("flags executable download paths", () => {
  const result = analyzeUrl("https://example.com/download/setup.exe");
  assert.ok(result.flags.some(flag => flag.code === "EXECUTABLE_DOWNLOAD_PATH"));
});

test("flags percent-encoded executable file extensions", () => {\n  const result = analyzeUrl("https://example.com/download/setup%2Eexe");\n  assert.ok(result.flags.some(flag => flag.code === "EXECUTABLE_DOWNLOAD_PATH"));\n});\n\ntest("flags possible brand impersonation", () => {
  const result = analyzeUrl("https://getadobeplayer-download.example/file");
  assert.ok(result.flags.some(flag => flag.code === "POSSIBLE_BRAND_IMPERSONATION"));
});

test("rejects overlong URLs", () => {
  assert.equal(analyzeUrl("https://example.com/" + "a".repeat(2050)).ok, false);
});
