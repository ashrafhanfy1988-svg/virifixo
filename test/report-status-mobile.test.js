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
const exportStart = script.indexOf('getElementById("exportEvidence")');
const exportEnd = script.indexOf('document.querySelectorAll("[data-go]")', exportStart);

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

test("report includes a UTC generation timestamp", () => {
  assert.match(report, /Report generated \(UTC\):/);
  assert.match(report, /new Date\(\)\.toISOString\(\)/);
});

test("SafeLink findings identify local heuristic scope and untested reputation checks", () => {
  assert.match(script, /INDICATORS REVIEWED \(LOCAL HEURISTICS ONLY\)/);
  assert.match(script, /External reputation \/ redirects \/ malware: NOT TESTED/);
  assert.match(script, /Status: ERROR/);
});

test("QR scan distinguishes decoder errors from a completed scan with no QR code", () => {
  assert.match(script, /Status: ERROR.*QR image decoding failed/s);
  assert.match(script, /Status: NOT_DETECTED.*no reviewable QR code was found/s);
});

test("QR payload verdicts are mapped to explicit indicator, caution, and sensitive-data statuses", () => {
  assert.match(script, /review\.verdict==="HIGH_RISK"\|\|review\.verdict==="BLOCK"\?"INDICATOR"/);
  assert.match(script, /review\.verdict===\"CAUTION\"\?\"CAUTION\"/);
  assert.match(script, /review\.verdict===\"SENSITIVE\"\?\"SENSITIVE_DATA\"/);
});

test("changing media, URL, or QR image invalidates the previous finding", () => {
  assert.match(script, /selectedMediaFile=mediaPicker\.files\?\.\[0\]\|\|null;reportData\.media=null/);
  assert.match(script, /safeLinkInput\"\)\.addEventListener\(\"input\",\(\)=>\{reportData\.safeLink=null/);
  assert.match(script, /qrImageInput\"\)\.addEventListener\(\"change\",\(\)=>\{reportData\.qr=\[\]/);
});


test("QR hash is retained when decoding fails or no QR code is found", () => {
  assert.match(script, /reportData\.qr=\[qrHashLine,sha256MeaningLine\(\),"Status: ERROR","QR image decoding failed/);
  assert.match(script, /reportData\.qr=\[qrHashLine,sha256MeaningLine\(\),"Status: NOT_DETECTED","QR decoder completed/);
  assert.match(script, /reportData\.qr=\[qrHashLine,sha256MeaningLine\(\),"Status: ERROR","Local QR scan failed/);
});

test("media hash remains in the report when preview or metadata analysis fails", () => {
  assert.match(script, /Analysis incomplete: .*sha256Line,"Hash scope: exact selected file bytes",sha256MeaningLine\(\),"Malware scan: NOT PERFORMED"/s);
});


test("evidence export is user-triggered, local JSON, and carries explicit limitations", () => {
  assert.match(script, /getElementById\("exportEvidence"\)\.addEventListener\("click"/);
  assert.match(script, /schema:"virifixo\.evidence-report"/);
  assert.match(script, /overall_status:"INSUFFICIENT_CHECKS"/);
  assert.match(script, /new Blob\(\[JSON\.stringify\(report,null,2\)\]/);
  assert.match(script, /createObjectURL\(blob\)/);
  assert.match(script, /checks_not_performed:/);
  assert.match(script, /SHA-256 identifies exact file bytes; it does not prove authorship or authenticity/);
  assert.ok(exportEnd>0, "Export handler boundary must exist");
  assert.doesNotMatch(script.slice(script.indexOf('getElementById("exportEvidence")'), exportEnd), /fetch\s*\(|XMLHttpRequest|sendBeacon/);
});

test("evidence export warns that user-entered information may be included", () => {
  assert.match(html, /export is generated locally on this device/i);
  assert.match(html, /may include URLs and contact details entered/i);
});

test("bilingual report applies automatic paragraph direction to mixed Arabic and English evidence", () => {
  assert.match(script, /meta\.dir="auto"/);
  assert.match(script, /summary\.dir="auto"/);
  assert.match(script, /h\.dir="auto";p\.dir="auto";p\.className="report-text"/);
  assert.match(html, /unicode-bidi:plaintext/);
  assert.match(script, /document\.documentElement\.dir=lang==="ar"\?"rtl":"ltr"/);
});

test("report can print only the report and offers browser Save as PDF", () => {
  assert.match(html, /id="printReport"/);
  assert.match(script, /getElementById\("printReport"\)\.addEventListener\("click"/);
  assert.match(script, /window\.print\(\)/);
  assert.match(script, /afterprint/);
  assert.match(html, /@media print/);
  assert.match(html, /body\.print-report \.app>main>\.screen:not\(#report\)/);
});

test("SHA-256 report explains exact-byte identity and does not imply authenticity or safety", () => {
  assert.match(script, /Hash scope: exact selected file bytes/);
  assert.match(script, /SHA-256 meaning: a fingerprint of the selected file bytes/);
  assert.match(script, /do not prove authenticity, authorship, source, capture time/);
  assert.match(script, /دلالة SHA-256: بصمة محسوبة من بايتات الملف المحدد/);
});

test("EXIF report explains that metadata may be missing, altered, or stripped", () => {
  assert.match(script, /EXIF limitation: metadata may be absent, edited, or stripped/);
  assert.match(script, /حدود EXIF: قد تكون البيانات غائبة أو معدلة أو محذوفة/);
});
