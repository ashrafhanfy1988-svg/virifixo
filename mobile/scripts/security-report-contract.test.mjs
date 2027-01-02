import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const verdicts = require("../www/report-verdicts.js");
const safeLink = require("../www/safelink-analyzer.js");
const qrShield = require("../www/qr-shield.js");
const appSource = fs.readFileSync(new URL("../www/app.js", import.meta.url), "utf8");

test("SafeLink accepts a public HTTPS URL but clearly discloses limited checks", () => {
  const result = safeLink.analyze("https://example.com/path");
  assert.equal(result.ok, true);
  assert.equal(result.verdict, "NO_OBVIOUS_FLAGS");
  assert.ok(result.limitations.some(item => /No DNS, reputation, malware/i.test(item)));
  assert.ok(result.limitations.some(item => /not prove a link is safe/i.test(item)));
});

test("SafeLink rejects local/private destinations and embedded credentials", () => {
  assert.throws(() => safeLink.analyze("http://127.0.0.1/"), /private|special-purpose/i);
  assert.throws(() => safeLink.analyze("http://192.168.1.1/"), /private|special-purpose/i);
  assert.throws(() => safeLink.analyze("https://user:pass@example.com/"), /credentials/i);
});

test("SafeLink flags suspicious URL text without claiming confirmed fraud", () => {
  const result = safeLink.analyze("http://example.com/login?next=https%3A%2F%2Foutside.example");
  assert.equal(result.verdict, "HIGH_RISK");
  assert.ok(result.flags.some(flag => flag.code === "HTTP_NOT_ENCRYPTED"));
  assert.ok(result.flags.some(flag => flag.code === "SENSITIVE_LANGUAGE"));
  assert.ok(result.flags.some(flag => flag.code === "EXTERNAL_REDIRECT_PARAMETER"));
  assert.match(result.message, /not a determination/i);
});

test("QR Shield treats a normal web URL as review-only, not as verified safe", () => {
  const result = qrShield.analyzePayload("https://example.com/");
  assert.equal(result.ok, true);
  assert.equal(result.type, "WEB_URL");
  assert.equal(result.verdict, "REVIEW");
});

test("QR Shield rejects private destinations and identifies brand look-alikes", () => {
  const privateResult = qrShield.analyzePayload("http://192.168.0.1/");
  assert.equal(privateResult.verdict, "BLOCK");
  const lookalike = qrShield.analyzePayload("https://paypa1-login.example.com/");
  assert.equal(lookalike.verdict, "HIGH_RISK");
  assert.ok(lookalike.indicators.some(line => /look-alike|official domain/i.test(line)));
});

test("unsupported QR text is not promoted to a confirmed threat by report verdict aggregation", () => {
  const collected = verdicts.collect([], ["Type: UNKNOWN_TEXT", "VERDICT: REVIEW"]);
  assert.deepEqual(collected, []);
});

test("QR combined verdict takes precedence over its generic decoder verdict", () => {
  const collected = verdicts.collect([], [
    "VERDICT: REVIEW",
    "COMBINED QR/SAFELINK VERDICT: HIGH_RISK"
  ]);
  assert.deepEqual(collected, ["HIGH_RISK"]);
});

test("report source keeps security states explicit and clears unrelated report categories", () => {
  for (const state of ["NOT SCANNED", "NOT VERIFIED", "NOT CHECKED"]) {
    assert.ok(appSource.includes(state), `missing honest state: ${state}`);
  }
  for (const category of ["youtube", "media", "safeLink", "qr", "qrImage"]) {
    assert.ok(appSource.includes(`"${category}"`), `missing report category: ${category}`);
  }
  assert.match(appSource, /function clearReportExcept\(keep\)/);
  assert.match(appSource, /function renderReport\(\)/);
  assert.match(appSource, /VIRIFIXOReportVerdicts\.collect/);
  assert.match(appSource, /No validated AI-media detector ran/);
  assert.match(appSource, /No antivirus or malware engine scanned/);
  assert.match(appSource, /did not inspect your device, accounts, sessions, or network for intrusion/i);
});
