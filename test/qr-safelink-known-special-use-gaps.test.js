"use strict";

const { test } = require("node:test");
const assert = require("node:assert/strict");
const { analyzePayload } = require("../public/qr-shield.js");
const { analyzeUrl } = require("../lib/safelink.js");

const SPECIAL_USE_VECTORS = [
  ["shared address space", "http://100.64.0.1/"],
  ["shared address space upper boundary", "http://100.127.255.254/"],
  ["IPv4 protocol assignments", "http://192.0.0.8/"],
  ["IPv4 TEST-NET-1", "http://192.0.2.1/"],
  ["IPv4 deprecated relay anycast", "http://192.88.99.1/"],
  ["IPv4 TEST-NET-2", "http://198.51.100.2/"],
  ["IPv4 TEST-NET-3", "http://203.0.113.5/"],
  ["IPv4 benchmarking", "http://198.18.0.1/"],
  ["IPv4 multicast", "http://224.0.0.1/"],
  ["IPv4 reserved high range", "http://240.0.0.1/"],
  ["IPv6 documentation", "http://[2001:db8::1]/"],
  ["IPv6 benchmarking", "http://[2001:2::1]/"]
];

test("QR Shield and SafeLink both block the shared special-use destination vectors", () => {
  for (const [label, url] of SPECIAL_USE_VECTORS) {
    const qr = analyzePayload(url);
    const safeLink = analyzeUrl(url);
    assert.equal(qr.ok, true, label + ": QR payload parses");
    assert.equal(qr.verdict, "BLOCK", label + ": QR Shield blocks");
    assert.equal(safeLink.ok, false, label + ": SafeLink rejects");
    assert.equal(safeLink.blocked, true, label + ": SafeLink marks blocked");
  }
});

test("public IPv4-mapped IPv6 remains reviewable rather than being overblocked", () => {
  for (const url of ["http://[::ffff:8.8.8.8]/", "http://[::ffff:0808:0808]/"]) {
    const qr = analyzePayload(url);
    const safeLink = analyzeUrl(url);
    assert.equal(qr.ok, true, url);
    assert.notEqual(qr.verdict, "BLOCK", url + ": QR Shield must not block a public mapped IPv4");
    assert.equal(safeLink.ok, true, url + ": SafeLink must not block a public mapped IPv4");
  }
});
