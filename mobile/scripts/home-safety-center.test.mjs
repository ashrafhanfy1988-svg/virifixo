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
  assert.match(html, /optional Detectra AI screening/);
  assert.match(html, /does not provide a full antivirus scan/);
  assert.match(html, /does not provide dedicated deepfake or audio analysis/);
});

const app = fs.readFileSync(new URL("../www/app.js", import.meta.url), "utf8");

test("report text separates outcome, next action, ID and generated time", () => {
  assert.match(app, /const overall=summary\.querySelector\("strong"\)/);
  assert.match(app, /const nextAction=summary\.querySelector\("p"\)/);
  assert.match(app, /tr\("Report ID:",[\s\S]*?\)\+meta\.id,\s*tr\("Scan started at: "[\s\S]*?tr\("Report created at: "/);
  assert.doesNotMatch(app, /Overall: "\+document\.getElementById\("reportSummary"\)\.textContent\.replace/);
});

test("YouTube generated timestamp is refreshed when metadata retrieval completes", () => {
  assert.match(app, /const checkedAt=new Date\(\)\.toISOString\(\);\s*completeReport\(checkedAt\);/);
  assert.match(app, /checkedAt,statistics:data\.statistics/);
});

test("local-media report timestamp is refreshed after the analysis finishes", () => {
  assert.match(app, /completeReport\(new Date\(\)\.toISOString\(\)\);\s*renderReport\(\);go\("report"\);/);
});

test("the report opens with five result categories and honest unknown states", () => {
  const report = html.match(/<section class="screen" id="report"[\s\S]*?<\/section>/)?.[0] || "";
  assert.match(report, /id="safetyStatusCards"/);
  for (const category of ["audio", "visual", "ai", "malware", "link", "intrusion", "source"]) assert.match(report, new RegExp(`data-category="${category}"`));
  assert.doesNotMatch(report, /data-category="hacker"/);
  assert.doesNotMatch(report, /data-category="virus"/);
  assert.match(report, /id="evidenceDisclosure" class="evidence-disclosure"/);
  assert.match(report, /View detailed evidence &amp; limitations/);
  assert.match(app, /NOT ESTABLISHED/);
  assert.match(app, /NOT CHECKED/);
  assert.match(app, /NOT PERFORMED/);
  assert.match(app, /channel-account compromise: NOT CHECKED/);
  assert.match(app, /Virus \/ malware scan: NOT PERFORMED/);
});

test("YouTube report distinguishes publishing account from original creator and publication date", () => {
  assert.match(app, /Publishing channel \/ account \(platform metadata\)/);
  assert.match(app, /Original creator:/);
  assert.match(app, /NOT VERIFIED — publishing account is not proof of original authorship/);
  assert.match(app, /YouTube publication date \(not original creation date\)/);
  assert.match(app, /Public official contact:/);
  assert.match(app, /Not retrieved or independently verified by this check/);
  assert.match(app, /No AI screening result is available/);
  assert.match(app, /AI-generated content, deepfakes, compositing, and visual edits were not assessed/);
});

test("report status cards use result-driven colors and keep unperformed checks neutral", () => {
  assert.match(html, /safety-status-safe/);
  assert.match(html, /safety-status-danger/);
  assert.match(html, /safety-status-warning/);
  assert.match(html, /data-category="source"/);
  assert.match(app, /NO OBVIOUS FLAGS — LIMITED CHECK/);
  assert.match(app, /HIGH-RISK INDICATOR/);
  assert.match(app, /NOT SCANNED/);
  assert.match(app, /PUBLIC PUBLISHER IDENTIFIED/);
  assert.match(app, /Virus \/ malware scan: NOT PERFORMED/);
});

test("the first report view shows seven distinct result categories", () => {
  const report = html.match(/<section class="screen" id="report"[\s\S]*?<\/section>/)?.[0] || "";
  for (const category of ["audio", "visual", "ai", "malware", "link", "intrusion", "source"]) assert.match(report, new RegExp(`data-category="${category}"`));
  assert.equal((report.match(/class="safety-status-card safety-status-unknown"/g)||[]).length, 7);
  assert.match(app, /CORE RESULTS/);
  assert.match(app, /NOT SCANNED/);
});

test("report copy share save and PDF actions remain visible outside collapsed evidence details", () => {
  const actions = html.indexOf('<div class="card" id="reportActions">');
  const details = html.indexOf('<details id="evidenceDisclosure"');
  assert.ok(actions >= 0 && details > actions, "report actions must precede the collapsed details disclosure");
  assert.match(html, /id="copyUnifiedReport"/);
  assert.match(html, /id="shareCheckReport"/);
  assert.match(html, /id="shareUnifiedReport"/);
  assert.match(html, /id="saveUnifiedReport"/);
  assert.match(html, /id="printUnifiedReport"/);
  assert.match(app, /window\.VIRIFIXOAndroid\.shareText/);
  assert.match(app, /window\.VIRIFIXOAndroid\.saveText/);
  assert.match(app, /shareCheckReport/);
  assert.match(app, /saveCheckReport/);
  assert.match(app, /window\.VIRIFIXOAndroid\.saveText/);
  assert.match(app, /window\.VIRIFIXOAndroid\.printReport/);
  assert.match(app, /window\.virifixoNativeReportResult/);
});
