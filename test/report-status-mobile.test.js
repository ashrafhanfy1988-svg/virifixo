"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const html = fs.readFileSync(path.join(__dirname, "../mobile/www/index.html"), "utf8");
const match = html.match(/<script>([\s\S]*?)<\/script>/);
assert.ok(match, "Inline app script must exist");
const script = match[1];
const start = script.indexOf("function renderReport");
const end = script.indexOf("function go(", start);
assert.ok(start >= 0 && end > start, "Report renderer must exist");
const report = script.slice(start, end);

test("report defaults to insufficient checks rather than implying overall safety", () => {
  assert.match(report, /OVERALL STATUS: INSUFFICIENT CHECKS/);
  assert.match(report, /لا تعتبر النتيجة ضماناً للسلامة/);
});

test("report explicitly marks malware and antivirus scanning as not tested", () => {
  assert.match(report, /Antivirus and malware scanning: NOT TESTED/);
});

test("report explicitly marks external URL reputation as not tested", () => {
  assert.match(report, /External URL reputation and threat-intelligence lookup: NOT TESTED/);
});

test("report explicitly marks AI and composite-media detection as not tested", () => {
  assert.match(report, /AI-generated image\/video detection: NOT TESTED/);
  assert.match(report, /Composite-image and forensic manipulation detection: NOT TESTED/);
});

test("report does not claim cross-platform account ownership verification", () => {
  assert.match(report, /account-ownership verification are NOT TESTED/);
  assert.match(report, /YouTube\/Facebook\/WhatsApp account ownership verification: NOT TESTED/);
});

test("report keeps the limitation note against interpreting a clean result as safe", () => {
  assert.match(report, /does not mean safe/i);
  assert.match(report, /لا تعني أن المحتوى آمن/);
});

test("report status and untested checks are localized in Arabic", () => {
  assert.match(report, /فحوص غير مكتملة/);
  assert.match(report, /فحوص لم تُنفذ \(NOT TESTED\)/);
});
