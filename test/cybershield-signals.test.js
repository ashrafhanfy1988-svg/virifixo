"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const { analyze, extractUrls } = require("../public/cybershield-signals");

test("extracts bounded unique URLs from pasted text", () => {
  assert.deepEqual(extractUrls("See https://example.com/a and https://example.com/a"), ["https://example.com/a"]);
});

test("device-linking language is a preliminary signal, not a confirmed finding", () => {
  const result = analyze("Scan this QR code to link your desktop device");
  assert.equal(result.assessment, "review_recommended");
  assert.equal(result.confirmedDetection, false);
  assert.ok(result.findings.some(item => item.code === "messaging_device_linking_language"));
  assert.equal(result.coverage.deviceInspection, false);
});

test("urgency plus device linking raises a suspicious-pattern warning", () => {
  const result = analyze("Your session expired. Scan this QR code to link your device and enter your verification code.");
  assert.ok(result.findings.some(item => item.code === "account_takeover_pressure" && item.level === "suspicious_pattern"));
  assert.equal(result.confirmedDetection, false);
});

test("official messaging domains are context only, not a safety verdict", () => {
  const result = analyze("Open https://wa.me/123456789");
  assert.equal(result.assessment, "no_high_confidence_indicator");
  assert.ok(result.recognizedContext.some(item => item.code === "recognized_messaging_domain"));
  assert.equal(result.confirmedDetection, false);
});

test("messaging brand look-alike domains are flagged", () => {
  const result = analyze("Continue at https://whatsapp-login.example.net/link");
  assert.ok(result.findings.some(item => item.code === "messaging_brand_lookalike_domain"));
});

test("unsolicited profile or device-update language is only a preliminary signal", () => {
  const result = analyze("Install this configuration profile to secure your phone");
  assert.ok(result.findings.some(item => item.code === "spyware_delivery_lure_language" && item.level === "preliminary_signal"));
  assert.equal(result.coverage.spywareScan, false);
});

test("a curated exact IOC match includes provenance and is not automatically a confirmed incident", () => {
  const result = analyze("Review https://bad.example/path", {
    knownIndicators: [{ value: "bad.example", source: "Test feed", lastVerified: "2026-12-10", confidence: "high" }]
  });
  const match = result.findings.find(item => item.code === "curated_threat_intelligence_match");
  assert.ok(match);
  assert.equal(match.detail.source, "Test feed");
  assert.equal(result.assessment, "known_indicator_match");
  assert.equal(result.confirmedDetection, false);
});

test("stale or incomplete IOC records are ignored", () => {
  const result = analyze("Review https://bad.example/path", {
    knownIndicators: [{ value: "bad.example", source: "Test feed" }]
  });
  assert.equal(result.assessment, "no_high_confidence_indicator");
});

test("QR and pasted content are never opened or sent by the analyzer", () => {
  const result = analyze("https://example.com/link");
  assert.equal(result.coverage.networkRequests, false);
  assert.equal(result.coverage.QRImageDecoding, false);
});

test("input and IOC lists are bounded", () => {
  const result = analyze("x".repeat(20000), { knownIndicators: Array.from({length: 700}, (_, i) => ({value: "host" + i + ".example", source: "test", lastVerified: "2026-12-10"})) });
  assert.ok(result.findings.length < 100);
});

test("sensitive URL query and fragment values are never echoed in findings", () => {
  const secret = "VERY_PRIVATE_SESSION_TOKEN_123";
  const result = analyze("Review https://example.com/link?access_token=" + secret + "#session=" + secret);
  const serialized = JSON.stringify(result);
  assert.equal(serialized.includes(secret), false);
  assert.equal(result.confirmedDetection, false);
});

test("messaging look-alike plus QR urgency remains a suspicious pattern, not confirmation", () => {
  const result = analyze("Your session expired. Scan this QR code to link your desktop device: https://whatsapp-login.example.net/pair");
  assert.ok(result.findings.some(item => item.code === "account_takeover_pressure"));
  assert.ok(result.findings.some(item => item.code === "messaging_brand_lookalike_domain"));
  assert.equal(result.confirmedDetection, false);
});

test("recognized official domain never suppresses separate suspicious message language", () => {
  const result = analyze("Your account will be blocked. Scan this QR code to link your device: https://wa.me/123456789");
  assert.ok(result.findings.some(item => item.code === "account_takeover_pressure"));
  assert.ok(result.recognizedContext.some(item => item.code === "recognized_messaging_domain"));
  assert.equal(result.confirmedDetection, false);
});

test("stale, expired, future-dated, or malformed IOC records are ignored", () => {
  const today = new Date().toISOString().slice(0, 10);
  const result = analyze("Review https://bad.example/path", {
    knownIndicators: [
      { value: "bad.example", source: "Old feed", lastVerified: "2020-01-01" },
      { value: "bad.example", source: "Expired feed", lastVerified: today, expiresAt: "2020-01-01" },
      { value: "bad.example", source: "Future feed", lastVerified: "2999-01-01" },
      { value: "https://bad.example/path", source: "Malformed value", lastVerified: today }
    ]
  });
  assert.equal(result.assessment, "no_high_confidence_indicator");
  assert.equal(result.confirmedDetection, false);
});

test("fresh IOC records require source provenance and exact host-only values", () => {
  const today = new Date().toISOString().slice(0, 10);
  const result = analyze("Review https://bad.example/path", {
    knownIndicators: [{ value: "bad.example", source: "Verified test feed", lastVerified: today, expiresAt: "2999-01-01", confidence: "high" }]
  });
  assert.equal(result.assessment, "known_indicator_match");
  assert.equal(result.findings[0].detail.source, "Verified test feed");
});

test("QR payload context flags pairing-related URL paths without claiming compromise", () => {
  const result = analyze("https://web.example.net/session/pair", { inputType: "qr_payload" });
  assert.ok(result.findings.some(item => item.code === "qr_device_pairing_destination" && item.level === "preliminary_signal"));
  assert.equal(result.confirmedDetection, false);
  assert.equal(result.coverage.QRImageDecoding, false);
});

test("ordinary pasted URL is not classified as a QR pairing payload", () => {
  const result = analyze("https://web.example.net/session/pair");
  assert.equal(result.findings.some(item => item.code === "qr_device_pairing_destination"), false);
});
