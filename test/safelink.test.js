"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const { analyzeUrl } = require("../lib/safelink");

test("rejects empty, malformed, and non-web URLs", () => {
  assert.equal(analyzeUrl("").ok, false);
  assert.equal(analyzeUrl("not a url").ok, false);
  assert.equal(analyzeUrl("javascript:alert(1)").ok, false);
  assert.equal(analyzeUrl("file:///etc/passwd").ok, false);
});

test("blocks local hostnames and private IPv4/IPv6 destinations", () => {
  for (const url of [
    "http://localhost/admin", "http://127.0.0.1/", "http://10.0.0.2/",
    "http://192.168.1.10/", "http://169.254.169.254/latest/meta-data/",
    "http://[::1]/", "http://[fe80::1]/", "http://[::ffff:127.0.0.1]/"
  ]) assert.equal(analyzeUrl(url).blocked, true, url);
});

test("blocks IPv4 special-purpose, documentation, benchmarking and multicast ranges", () => {
  for (const ip of [
    "0.0.0.1", "100.64.0.1", "100.127.255.254", "192.0.0.8",
    "192.0.2.10", "192.88.99.1", "198.18.0.1", "198.19.255.254",
    "198.51.100.7", "203.0.113.9", "224.0.0.1", "240.0.0.1"
  ]) assert.equal(analyzeUrl("https://" + ip + "/").blocked, true, ip);
});

test("classifies IPv4-mapped IPv6 using the embedded IPv4 address", () => {
  assert.equal(analyzeUrl("http://[::ffff:192.168.1.1]/").blocked, true);
  assert.equal(analyzeUrl("http://[::ffff:c000:0201]/").blocked, true);
  const publicMapped = analyzeUrl("https://[::ffff:0808:0808]/");
  assert.equal(publicMapped.blocked, undefined);
  assert.equal(publicMapped.ok, true);
});

test("blocks IPv6 documentation and benchmarking ranges", () => {
  for (const ip of ["2001:db8::1", "2001:2::1"]) {
    assert.equal(analyzeUrl("https://[" + ip + "]/").blocked, true, ip);
  }
});

test("rejects embedded credentials and overlong input", () => {
  assert.equal(analyzeUrl("https://user:pass@example.com").ok, false);
  assert.equal(analyzeUrl("https://example.com/" + "a".repeat(2050)).ok, false);
});

test("redacts and flags sensitive query and fragment parameters in results", () => {
  for (const input of [
    "https://example.com/path?access_token=private-query-value",
    "https://example.com/path#access_token=private-fragment-value",
    "https://example.com/path?client_secret=private-secret&keep=this"
  ]) {
    const result = analyzeUrl(input);
    assert.equal(result.ok, true);
    assert.ok(result.flags.some(flag => flag.code === "SENSITIVE_URL_PARAMETER"));
    assert.equal(result.normalizedUrl.includes("private-query-value"), false);
    assert.equal(result.normalizedUrl.includes("private-fragment-value"), false);
    assert.equal(result.normalizedUrl.includes("private-secret"), false);
  }
  const ordinary = analyzeUrl("https://example.com/path?campaign=spring");
  assert.equal(ordinary.normalizedUrl.includes("campaign=spring"), true);
  assert.equal(ordinary.flags.some(flag => flag.code === "SENSITIVE_URL_PARAMETER"), false);
});

test("flags shortened links without following redirects", () => {
  const result = analyzeUrl("https://bit.ly/example");
  assert.equal(result.verdict, "CAUTION");
  assert.equal(result.redirectStatus, "NOT_CHECKED");
  assert.ok(result.flags.some(flag => flag.code === "SHORTENED_URL"));
});

test("flags encoded executable downloads and combined video-update lures", () => {
  assert.ok(analyzeUrl("https://example.com/download/setup%2Eexe").flags.some(f => f.code === "EXECUTABLE_DOWNLOAD_PATH"));
  assert.ok(analyzeUrl("https://example.com/confidential-video/player-update").flags.some(f => f.code === "VIDEO_PLAYER_UPDATE_LURE"));
});

test("flags deceptive brand domains and punycode hosts", () => {
  assert.ok(analyzeUrl("https://youtube.com.attacker.example/video").flags.some(f => f.code === "POSSIBLE_BRAND_IMPERSONATION"));
  assert.ok(analyzeUrl("https://xn--pple-43d.com/").flags.some(f => f.code === "PUNYCODE_HOST"));
  assert.equal(analyzeUrl("https://youtube.com./watch?v=abc123").flags.some(f => f.code === "POSSIBLE_BRAND_IMPERSONATION"), false);
  assert.ok(analyzeUrl("https://youtube-login.attacker.example/").flags.some(f => f.code === "POSSIBLE_BRAND_IMPERSONATION"));
  assert.equal(analyzeUrl("https://myyoutube-tools.example/").flags.some(f => f.code === "POSSIBLE_BRAND_IMPERSONATION"), false);
  assert.equal(analyzeUrl("https://googleusercontent.example/").flags.some(f => f.code === "POSSIBLE_BRAND_IMPERSONATION"), false);
});

test("detects Unicode homoglyphs imitating known brands without flagging official domains", () => {
  const appleLookalike = analyzeUrl("https://аррӏе.com/login");
  assert.ok(appleLookalike.flags.some(flag => flag.code === "HOMOGRAPH_BRAND_IMPERSONATION"));
  assert.equal(appleLookalike.verdict, "HIGH_RISK");

  const googleLookalike = analyzeUrl("https://gοοgle.example/account");
  assert.ok(googleLookalike.flags.some(flag => flag.code === "HOMOGRAPH_BRAND_IMPERSONATION"));

  for (const url of [
    "https://accounts.google.com/",
    "https://login.microsoft.com/",
    "https://www.apple.com/"
  ]) {
    assert.equal(analyzeUrl(url).flags.some(flag =>
      flag.code === "HOMOGRAPH_BRAND_IMPERSONATION" ||
      flag.code === "POSSIBLE_BRAND_IMPERSONATION"), false, url);
  }
});

test("detects IDN brand homographs in Unicode and ASCII-compatible forms", () => {
  const unicodeHost = "раураӏ.com";
  const punycodeHost = new URL("https://" + unicodeHost + "/").hostname;

  for (const host of [unicodeHost, punycodeHost, "раураӏ.example.com"]) {
    const result = analyzeUrl("https://" + host + "/signin");
    assert.ok(result.flags.some(flag =>
      flag.code === "HOMOGRAPH_BRAND_IMPERSONATION"), host);
  }

  const unrelatedInternationalDomain = analyzeUrl("https://пример.рф/");
  assert.equal(unrelatedInternationalDomain.flags.some(flag =>
    flag.code === "HOMOGRAPH_BRAND_IMPERSONATION"), false);
  assert.ok(unrelatedInternationalDomain.flags.some(flag =>
    flag.code === "PUNYCODE_HOST"));
});

test("handles domain boundaries and legitimate brand subdomains conservatively", () => {
  for (const url of [
    "https://paypal.com.attacker.example/",
    "https://secure.paypal.com.attacker.example/",
    "https://accounts.amazon.com/",
    "https://login.paypal.com/",
    "https://cdn.login.paypal.com/"
  ]) {
    const flagged = analyzeUrl(url).flags.some(flag =>
      flag.code === "POSSIBLE_BRAND_IMPERSONATION");
    if (url.includes("attacker.example")) assert.equal(flagged, true, url);
    else assert.equal(flagged, false, url);
  }

  for (const url of [
    "https://notpaypal.example/",
    "https://myamazon-tools.example/",
    "https://example.com/path/paypal-login"
  ]) {
    assert.equal(analyzeUrl(url).flags.some(flag =>
      flag.code === "POSSIBLE_BRAND_IMPERSONATION"), false, url);
  }
});

test("detects additional major-brand impersonation and Unicode lookalikes", () => {
  for (const url of [
    "https://amazon-security.attacker.example/login",
    "https://paypal-login.attacker.example/",
    "https://netflix-account.attacker.example/",
    "https://instagram-verify.attacker.example/",
    "https://linkedin-support.attacker.example/",
    "https://tiktok-security.attacker.example/"
  ]) {
    assert.ok(analyzeUrl(url).flags.some(flag => flag.code === "POSSIBLE_BRAND_IMPERSONATION"), url);
  }

  const paypalLookalike = analyzeUrl("https://раураӏ.com/signin");
  assert.ok(paypalLookalike.flags.some(flag => flag.code === "HOMOGRAPH_BRAND_IMPERSONATION"));
  assert.equal(analyzeUrl("https://www.paypal.com/").flags.some(flag =>
    flag.code === "HOMOGRAPH_BRAND_IMPERSONATION" ||
    flag.code === "POSSIBLE_BRAND_IMPERSONATION"), false);
});

test("does not treat an @ sign in a query value as authority deception", () => {
  assert.equal(analyzeUrl("https://example.com/contact?email=user@example.com").flags.some(f => f.code === "AT_SYMBOL_IN_URL"), false);
  assert.ok(analyzeUrl("https://@example.com/path").flags.some(f => f.code === "AT_SYMBOL_IN_URL"));
});

test("does not claim a low-indicator URL is safe", () => {
  const result = analyzeUrl("https://example.com/path");
  assert.equal(result.verdict, "NO_KNOWN_INDICATORS");
  assert.match(result.message, /لا يثبت/);
  assert.equal(result.reputationStatus, "NOT_CONNECTED");
  assert.equal(result.flags.length, 0);
});


test("redacts session IDs and OAuth secrets inside route-style URL fragments", () => {
  const inputs = [
    "https://example.com/callback?sessionid=private-session-id",
    "https://example.com/callback#/complete?access_token=private-route-token&state=keep",
    "https://example.com/callback#state=keep&refresh_token=private-refresh-token",
    "https://example.com/callback?%73essionid=encoded-session"
  ];
  const secrets = ["private-session-id","private-route-token","private-refresh-token","encoded-session"];
  for (const input of inputs) {
    const result = analyzeUrl(input);
    assert.equal(result.ok,true,input);
    assert.ok(result.flags.some(flag => flag.code === "SENSITIVE_URL_PARAMETER"),input);
    for (const secret of secrets) {
      assert.equal(JSON.stringify(result).includes(secret),false,input);
    }
    assert.ok(result.normalizedUrl.includes("[REDACTED]"),input);
  }
});
