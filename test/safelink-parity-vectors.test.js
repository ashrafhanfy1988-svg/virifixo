"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const { analyzePayload } = require("../public/qr-shield.js");
const { analyzeUrl } = require("../lib/safelink.js");

// These are deliberately limited to destinations both analyzers currently
// promise to block. Reserved/documentation ranges are tracked separately
// because QR Shield currently reports some of them as review indicators.
const PRIVATE_DESTINATION_VECTORS = [
  ["localhost", "http://localhost/admin"],
  ["localhost subdomain", "http://printer.localhost/status"],
  ["local domain", "http://router.local/"],
  ["internal domain", "http://service.internal/"],
  ["metadata hostname", "http://metadata.google.internal/latest/"],
  ["IPv4 loopback", "http://127.0.0.1/"],
  ["IPv4 private 10/8", "http://10.20.30.40/"],
  ["IPv4 private 192.168/16", "http://192.168.1.1/"],
  ["IPv4 link-local", "http://169.254.10.20/"],
  ["IPv4 private 172.16/12", "http://172.20.1.2/"],
  ["IPv6 loopback", "http://[::1]/"],
  ["IPv6 unspecified", "http://[::]/"],
  ["IPv6 unique-local", "http://[fd12:3456::1]/"],
  ["IPv6 link-local", "http://[fe80::1]/"],
  ["IPv4-mapped IPv6 loopback", "http://[::ffff:127.0.0.1]/"],
  ["IPv4-mapped IPv6 private", "http://[::ffff:192.168.1.2]/"],
  // WHATWG URL parsing canonicalizes these legacy numeric forms to 127.0.0.1.
  ["IPv4 octal notation", "http://0177.0.0.1/"],
  ["IPv4 hexadecimal integer", "http://0x7f000001/"],
  ["IPv4 decimal integer", "http://2130706433/"],
  ["IPv4 shortened loopback", "http://127.1/"],
  ["IPv4 hexadecimal shortened loopback", "http://0x7f.1/"],
  ["IPv4 backslash authority parsing", "http:\\\\127.0.0.1\\admin"],
  ["Unicode full-stop separators", "http://127。0。0。1/"]
];

test("QR Shield and SafeLink both block the shared private-destination vectors", () => {
  for (const [label, url] of PRIVATE_DESTINATION_VECTORS) {
    const qr = analyzePayload(url);
    const safeLink = analyzeUrl(url);

    assert.equal(qr.ok, true, label + ": QR payload should be parsed");
    assert.equal(qr.verdict, "BLOCK", label + ": QR Shield verdict");
    assert.equal(safeLink.ok, false, label + ": SafeLink must reject");
    assert.equal(safeLink.blocked, true, label + ": SafeLink must mark blocked");
  }
});

test("both analyzers accept a public control hostname without treating it as local", () => {
  const url = "https://example.org/resource";
  const qr = analyzePayload(url);
  const safeLink = analyzeUrl(url);

  assert.equal(qr.ok, true);
  assert.notEqual(qr.verdict, "BLOCK");
  assert.equal(qr.host, "example.org");
  assert.equal(safeLink.ok, true);
  assert.equal(safeLink.hostname, "example.org");
  assert.equal(safeLink.blocked, undefined);
});

test("both analyzers return stable local classifications for repeated inputs", () => {
  for (const [, url] of PRIVATE_DESTINATION_VECTORS) {
    const firstQr = analyzePayload(url);
    const secondQr = analyzePayload(url);
    const firstSafeLink = analyzeUrl(url);
    const secondSafeLink = analyzeUrl(url);

    assert.equal(secondQr.verdict, firstQr.verdict, url);
    assert.equal(secondSafeLink.blocked, firstSafeLink.blocked, url);
    assert.equal(firstQr.verdict, "BLOCK", url);
    assert.equal(firstSafeLink.blocked, true, url);
  }
});
