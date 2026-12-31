import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const app = readFileSync(new URL("../www/app.js", import.meta.url), "utf8");
const html = readFileSync(new URL("../www/index.html", import.meta.url), "utf8");

test("YouTube-only report leads with the actual scope of the check", () => {
  assert.match(app, /PUBLIC VIDEO METADATA ONLY — SAFETY AND AUTHENTICITY NOT VERIFIED/);
  assert.match(app, /does not scan the video or link for malware, or detect AI edits/);
  assert.match(app, /PUBLIC CHANNEL DETAILS ONLY — ACCOUNT OWNERSHIP NOT VERIFIED/);
});

test("the first result separates the five user-facing evidence categories", () => {
  for (const key of ["audio", "visual", "malware", "link", "source"]) {
    assert.match(app, new RegExp(`key:"${key}"`));
    assert.match(html, new RegExp(`data-category="${key}"`));
  }
  assert.match(app, /NOT ANALYZED/);
  assert.match(app, /NOT SCANNED/);
  assert.match(app, /NO OBVIOUS FLAGS — LIMITED CHECK/);
  assert.match(app, /QR DECODED — LINK NOT CHECKED/);
});

test("local image and video reports never imply antivirus or AI analysis", () => {
  assert.match(app, /AI-generation \/ manipulation analysis: NOT TESTED/);
  assert.match(app, /Malware scan: NOT PERFORMED/);
  assert.match(app, /Audio analysis: NOT PERFORMED/);
  assert.match(app, /reportData.mediaKind=file.type.startsWith\("image\/"\)/);
});

test("source card presents public publisher facts with explicit ownership limits", () => {
  assert.match(app, /Published by: /);
  assert.match(app, /Published on: /);
  assert.match(app, /Public platform details do not prove account ownership or original authorship/);
});

test("first-view cards show category and status, with concise public publisher facts only", () => {
  assert.match(app, /card\.append\(label,state\)/);
  assert.match(app, /card\.dataset\.detail=item\.detail/);
  assert.match(app, /summary:sourceSummary/);
  assert.match(app, /if\(item\.summary\)\{const summaryLine=document\.createElement\("small"\)/);
  assert.match(app, /Published by: /);
  assert.match(app, /Published: /);
  assert.match(app, /Core result explanations/);
  assert.match(app, /const detail=card\.dataset\.detail/);
  const report = html.match(/<section class="screen" id="report"[\s\S]*?<\/section>/)?.[0] || "";
  assert.doesNotMatch(report, /data-category="audio"[\s\S]*?<small>/);
});

test("exported report begins with the same core result categories before detailed evidence", () => {
  assert.match(app, /"CORE RESULTS",\s*\.\.\.coreResults,\s*"",\s*"DETAILED EVIDENCE"/);
  assert.match(app, /document\.querySelectorAll\("#safetyStatusCards \.safety-status-card"\)/);
});


test("each new check clears stale results from other media and security sections", () => {
  assert.match(app, /function clearReportExcept\(keep\)/);
  assert.match(app, /clearReportExcept\("youtube"\);beginReport\(\)/);
  assert.match(app, /clearReportExcept\("media"\);beginReport\(\)/);
  assert.match(app, /source==="SafeLink"\?\["safeLink","publisherSource"\]:source==="QR Shield"\?\["qr","qrImage","publisherSource"\]:source==="QR image"\?"qrImage":null/);
  assert.match(app, /Account compromise is not checked or monitored/);
});

test("limited URL and QR checks are not described as antivirus or destination verification", () => {
  assert.match(app, /A URL-text review is not a virus scan/);
  assert.match(app, /Destination reputation and page contents were not scanned/);
  assert.match(app, /No URL or QR security review has been run for this report/);
});


test("local image and video reports do not contain an empty YouTube evidence section", () => {
  assert.match(app, /if\(reportData\.youtube\|\|reportData\.youtubeError\)lines\.push\("","YOUTUBE"\);/);
  assert.doesNotMatch(app, /"Generated:",\s*meta\.createdAt,\s*"",\s*"YOUTUBE"/);
});


test("local image reports omit unrelated link, channel, and social-video checks", () => {
  assert.match(app, /const visibleItems=mediaOnly\?items\.filter\(item=>item\.key!==\"link\"&&\(localKind!==\"image\"\|\|item\.key!==\"audio\"\)\):items/);
  assert.match(app, /Local file metadata review completed; image content was not analyzed/);
  assert.match(app, /Only the selected file metadata was reviewed locally/);
  assert.match(app, /const localImageOnly=mediaOnly&&reportData\.mediaKind===\"image\"/);
  assert.match(app, /AI-generated image detection: NOT ANALYZED/);
  assert.match(app, /Image authenticity and original authorship: NOT ESTABLISHED/);
  assert.match(app, /\.\.\.\(mediaOnly\?\[\]:\[/);
});


test("local video reports use video-specific pending checks rather than image-only wording", () => {
  assert.match(app, /const localVideoOnly=mediaOnly&&reportData\.mediaKind===\"video\"/);
  assert.match(app, /Audio \/ synthetic speech analysis: NOT PERFORMED/);
  assert.match(app, /AI-generated video \/ visual manipulation detection: NOT ANALYZED/);
  assert.match(app, /Video authenticity and original authorship: NOT ESTABLISHED/);
});


test("local image report shows image, malware, and source only; it omits audio and link categories", () => {
  assert.match(app, /if\(mediaOnly&&localKind===\"image\"\)\{const visual=visibleItems\.find\(item=>item\.key===\"visual\"\);if\(visual\)visual\.label=tr\(\"IMAGE\",\"الصورة\"\);\}/);
  assert.match(app, /item\.key!==\"audio\"/);
  assert.match(app, /item\.key!==\"link\"/);
});


test("report timestamps distinguish scan start, scan completion, report creation, and PDF export", () => {
  assert.match(app, /scanStartedAt:iso,scanCompletedAt:null,reportCreatedAt:null,pdfExportStartedAt:null,pdfExportCompletedAt:null/);
  assert.match(app, /function completeReport\(checkedAt\)/);
  assert.match(app, /function formatReportTimestamp\(value\)/);
  assert.match(app, /Scan started at:/);
  assert.match(app, /Scan completed at:/);
  assert.match(app, /Report created at:/);
  assert.match(app, /PDF export started at:/);
  assert.match(app, /PDF export completed at:/);
  assert.match(app, /meta\.pdfExportCompletedAt=new Date\(\)\.toISOString\(\)/);
  assert.doesNotMatch(app, /"Generated:",\s*meta\.createdAt/);
});

test("legacy saved YouTube reports are upgraded without inventing a scan-start time", () => {
  assert.match(app, /normalizeReportMeta\(saved\.meta,saved\.youtube\.checkedAt\)/);
  assert.match(app, /scanStartedAt:meta\.scanStartedAt\|\|null/);
  assert.match(app, /scanCompletedAt:meta\.scanCompletedAt\|\|checkedAt\|\|legacyCreatedAt/);
  assert.match(app, /reportCreatedAt:legacyCreatedAt/);
});

test("report timestamps are formatted in the device local time zone", () => {
  assert.match(app, /timeZoneName:"short"/);
  assert.match(app, /lang==="ar"\?"ar-SA":"en-GB"/);
});


test("local image reports list only image-relevant pending checks", () => {
  assert.match(app, /localImageOnly[\s\S]*?AI-generated image detection: NOT ANALYZED[\s\S]*?Image authenticity and original authorship: NOT ESTABLISHED/);
  assert.match(app, /if\(!localImageOnly&&!localVideoOnly\)lines\.push/);
});

test("local video reports list audio and video-relevant pending checks", () => {
  assert.match(app, /localVideoOnly[\s\S]*?Audio \/ synthetic speech analysis: NOT PERFORMED[\s\S]*?Video authenticity and original authorship: NOT ESTABLISHED/);
});

test("EXIF embedded dates are explicitly described as unverified", () => {
  assert.match(app, /EXIF observations \(unverified metadata; embedded dates do not prove capture date\)/);
  assert.match(app, /EXIF date\/time is device-supplied metadata and was not independently verified as the original capture date/);
});

test("local media never guesses the original Facebook or WhatsApp publisher", () => {
  assert.match(app, /A Facebook or WhatsApp forwarded file alone does not identify its original uploader or account/);
  assert.match(app, /A public account name may be shown only when returned by a supported official public source/);
  assert.match(app, /no face matching, private phone lookup, or personal-location tracking is performed/);
  assert.match(app, /ملف أعيد توجيهه عبر Facebook أو WhatsApp لا يكشف وحده الحساب أو الناشر الأصلي/);
});

test("unified report distinguishes public URL identifiers from verified publisher identity", () => {
  assert.match(app, /URL CLUE ONLY — NOT VERIFIED/);
  assert.match(app, /PUBLIC PUBLISHER URL CLUES/);
  assert.match(app, /reportData\.publisherSource\.meaning/);
  assert.match(app, /reportData\.publisherSource\.privacy/);
  assert.match(app, /reportData\.publisherSource=null/);
  assert.match(app, /\["safeLink","publisherSource"\]/);
  assert.match(app, /\["qr","qrImage","publisherSource"\]/);
});

test("SafeLink and QR analysis attach only public URL-path publisher clues", () => {
  const security = readFileSync(new URL("../www/security-tools.js", import.meta.url), "utf8");
  assert.match(security, /inspectPublisherUrl\(raw\)/);
  assert.match(security, /inspectPublisherUrl\(payload\)/);
  assert.match(security, /No URL was sent and no link was opened/);
});
