import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";

const html = fs.readFileSync(new URL("../www/index.html", import.meta.url), "utf8");
const home = html.match(/<section class="screen" id="home">([\s\S]*?)<\/section>/)?.[1] || "";

test("home keeps the report entry visible and presents the available safety areas", () => {
  assert.ok(home, "home screen should exist");
  assert.match(html, /class="header-actions"[\s\S]*?data-go="report"/);
  assert.match(home, /id="homeReportButton"[^>]*data-go="report"/);
  assert.match(html, /id="youtubeReportShortcut"[^>]*data-go="report"/);
  assert.doesNotMatch(home, /id="homeReportButton"[^>]*hidden/);
  assert.match(home, /data-go="youtube"/);
  assert.match(home, /data-go="media"/);
  assert.match(home, /data-go="safelink"/);
  assert.match(home, /data-go="security"/);
  assert.match(home, /data-go="qr"/);
});

test("account security guidance does not claim to detect compromise", () => {
  assert.match(html, /id="security"/);
  assert.match(html, /Automatic account-compromise detection is not connected/);
  assert.match(html, /Never enter your password or verification code into VIRIFIXO/);
  assert.match(html, /guided checklist, not a hacker-detection scanner/);
  assert.match(html, /https:\/\/myaccount\.google\.com\/security/);
});

test("link and media capabilities are clearly bounded", () => {
  assert.match(html, /Link safety &amp; scam indicators/);
  assert.match(html, /URL-text patterns only; no page scan/);
  assert.match(html, /does not currently scan the device for viruses/);
  assert.match(html, /or analyze AI\/deepfake manipulation/);
});

const app = fs.readFileSync(new URL("../www/app.js", import.meta.url), "utf8");

test("report text separates outcome, next action, ID and generated time", () => {
  assert.match(app, /const overall=summary\.querySelector\("strong"\)/);
  assert.match(app, /const nextAction=summary\.querySelector\("p"\)/);
  assert.match(app, /"Overall:",\s*overall,\s*"Next action:",\s*nextAction,\s*"Report ID:",\s*meta\.id,\s*"Generated:",\s*meta\.createdAt/);
  assert.doesNotMatch(app, /Overall: "\+document\.getElementById\("reportSummary"\)\.textContent\.replace/);
});

test("YouTube generated timestamp is refreshed when metadata retrieval completes", () => {
  assert.match(app, /const checkedAt=new Date\(\)\.toISOString\(\);\s*reportData\.meta\.createdAt=checkedAt;/);
  assert.match(app, /checkedAt,statistics:data\.statistics/);
});

test("local-media report timestamp is refreshed after the analysis finishes", () => {
  assert.match(app, /if\(reportData\.meta\)reportData\.meta\.createdAt=new Date\(\)\.toISOString\(\);\s*renderReport\(\);go\("report"\);/);
});

test("the report opens as a three-category safety center with honest unknown states", () => {
  const report = html.match(/<section class="screen" id="report"[\s\S]*?<\/section>/)?.[0] || "";
  assert.match(report, /id="safetyStatusCards"/);
  assert.match(report, /data-category="safe"/);
  assert.match(report, /data-category="authenticity"/);
  assert.doesNotMatch(report, /data-category="hacker"/);
  assert.doesNotMatch(report, /data-category="virus"/);
  assert.match(report, /id="evidenceDisclosure" class="evidence-disclosure"/);
  assert.match(report, /View detailed evidence &amp; limitations/);
  assert.match(app, /NOT ESTABLISHED/);
  assert.match(app, /NOT CHECKED/);
  assert.match(app, /NOT PERFORMED/);
  assert.ok(app.includes("Hacker / channel-account compromise: NOT CHECKED"));
  assert.match(app, /Virus \/ malware scan: NOT PERFORMED/);
});

test("YouTube report distinguishes publishing account from original creator and publication date", () => {
  assert.match(app, /Publishing channel \/ account \(platform metadata\)/);
  assert.match(app, /Original creator:/);
  assert.match(app, /NOT VERIFIED — publishing account is not proof of original authorship/);
  assert.match(app, /YouTube publication date \(not original creation date\)/);
  assert.match(app, /Public official contact:/);
  assert.match(app, /Not retrieved or independently verified by this check/);
  assert.match(app, /The video itself was not analyzed for AI or editing/);
});

test("report status cards use result-driven colors and keep unperformed checks neutral", () => {
  assert.match(html, /safety-status-safe/);
  assert.match(html, /safety-status-danger/);
  assert.match(html, /safety-status-warning/);
  assert.match(html, /data-category="source"/);
  assert.match(app, /NO URL FLAGS FOUND/);
  assert.match(app, /HIGH RISK/);
  assert.match(app, /NOT CONFIRMED/);
  assert.match(app, /YOUTUBE DATA FOUND/);
  assert.match(app, /WE COULDN.T CONFIRM THIS VIDEO.S SAFETY/);
  assert.match(app, /We checked public YouTube details/);
  assert.match(app, /NOT VERIFIED/);
  assert.match(app, /No malware or authenticity scan was run/);
  assert.match(app, /Virus \/ malware scan: NOT PERFORMED/);
});

test("the first report view is limited to three summary categories", () => {
  assert.equal((html.match(/class="safety-status-card safety-status-unknown"/g)||[]).length, 3);
  assert.match(app, /Virus \/ malware scan: NOT PERFORMED/);
  assert.ok(app.includes("Hacker / channel-account compromise: NOT CHECKED"));
});


test("the main result is glanceable and does not expose report IDs or timestamps", () => {
  const report = html.match(/<section class="screen" id="report"[\s\S]*?<\/section>/)?.[0] || "";
  assert.match(report, /data-en="Your result"/);
  assert.match(report, /id="evidenceDisclosure"/);
  assert.doesNotMatch(app.slice(app.indexOf("function renderReport"), app.indexOf("function go(id)")), /summary\.append\(meta\)/);
  assert.match(app, /We checked public YouTube details, not the video itself/);
  assert.match(app, /YOUTUBE DATA FOUND/);
});

test("report screen offers a new-check action that resets previous report state", () => {
  const report = html.match(/<section class="screen" id="report"[\\s\\S]*?<\\/section>/)?.[0] || "";
  assert.match(report, /id="newCheckButton"/);
  assert.match(report, /＋ New check/);
  assert.match(report, /＋ فحص جديد/);
  assert.match(app, /newCheckButton.*?cancelYoutubeRequest\(\)/s);
  assert.match(app, /reportData\.youtube=null;reportData\.youtubeError=null;reportData\.media=null;reportData\.safeLink=null;reportData\.qr=null;reportData\.qrImage=null;reportData\.meta=null/);
  assert.match(app, /mediaPicker\.value="";selectedMediaFile=null/);
  assert.match(app, /go\("home"\)/);
});
