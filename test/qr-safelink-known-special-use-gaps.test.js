"use strict";

const { test } = require("node:test");
const assert = require("node:assert/strict");
const { analyzePayload } = require("../public/qr-shield.js");
const { analyzeUrl } = require("../lib/safelink.js");

// These vectors intentionally record known classification differences.
// They prevent accidental claims that QR Shield and SafeLink have full
// special-use/reserved-range parity before a separately reviewed runtime fix.
const KNOWN_SPECIAL_USE_GAPS = [
  ["shared address space", "http://100.64.0.1/"],
  ["IPv4 TEST-NET-1", "http://192.0.2.1/"],
  ["IPv4 TEST-NET-2", "http://198.51.100.2/"],
  ["IPv4 TEST-NET-3", "http://203.0.113.5/"],
  ["IPv4 benchmarking", "http://198.18.0.1/"],
  ["IPv4 multicast", "http://224.0.0.1/"],
  ["IPv6 documentation", "http://[2001:db8::1]/"]
];

test("known special-use range differences remain explicit and are never called safe", () => {
  for (const [label, url] of KNOWN_SPECIAL_USE_GAPS) {
    const qr = analyzePayload(url);
    const safeLink = analyzeUrl(url);

    assert.equal(qr.ok, true, label + ": QR payload parses");
    assert.notEqual(qr.verdict, "BLOCK", label + ": current QR behavior is recorded, not silently changed");
    assert.ok(["CAUTION", "REVIEW"].includes(qr.verdict), label + ": QR must retain a caution/review verdict");
    assert.equal(safeLink.ok, false, label + ": SafeLink currently rejects special-use range");
    assert.equal(safeLink.blocked, true, label + ": SafeLink marks destination blocked");
  }
});
