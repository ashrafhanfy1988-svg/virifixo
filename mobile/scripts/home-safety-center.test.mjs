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
  assert.match(app, /Account compromise: NOT CHECKED/);
  assert.match(app, /Virus \/ malware scan: NOT PERFORMED/);
});

test("YouTube report distinguishes publishing account from original creator and publication date", () => {
  assert.match(app, /Publishing channel \/ account \(platform metadata\)/);
  assert.match(app, /Original creator:/);
  assert.match(app, /NOT VERIFIED — publishing account is not proof of original authorship/);
  assert.match(app, /YouTube publication date \(not original creation date\)/);
  assert.match(app, /Public official contact:/);
  assert.match(app, /Not retrieved or independently verified by this check/);
  assert.match(app, /No AI, deepfake or forensic manipulation detector is connected/);
});

test("report status cards use result-driven colors and keep unperformed checks neutral", () => {
  assert.match(html, /safety-status-safe/);
  assert.match(html, /safety-status-danger/);
  assert.match(html, /safety-status-warning/);
  assert.match(html, /data-category="source"/);
  assert.match(app, /NO FLAGS IN LIMITED CHECK/);
  assert.match(app, /HIGH-RISK INDICATOR/);
  assert.match(app, /NOT CHECKED FOR MALWARE/);
  assert.match(app, /PUBLISHER IDENTIFIED/);
  assert.match(app, /Virus \/ malware scan: NOT PERFORMED/);
});

test("the first report view is limited to three summary categories", () => {
  assert.equal((html.match(/class="safety-status-card safety-status-unknown"/g)||[]).length, 3);
  assert.match(app, /Virus \/ malware scan: NOT PERFORMED/);
  assert.match(app, /Account compromise: NOT CHECKED/);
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


test("media report shortcut is placed below the image and video preview and hidden until a media result exists", () => {
  const media = html.match(/<section class="screen" id="media"[\s\S]*?<\/section>/)?.[0] || "";
  const preview = media.indexOf('id="mediaPreview"');
  const frames = media.indexOf('id="videoFrames"');
  const reportButton = media.indexOf('id="mediaEvidenceReportButton"');
  assert.ok(preview >= 0 && frames > preview && reportButton > frames);
  assert.match(media, /id="mediaEvidenceReportButton"[^>]*data-go="report"/);
  assert.match(app, /mediaReportButton\.hidden=!reportData\.media/);
});

test("each new check clears previous categories and SafeLink / QR reports retain only the latest result", () => {
  assert.match(app, /for\(const key of \["youtube","youtubeError","media","safeLink","qr","qrImage"\]\)reportData\[key\]=null/);
  assert.match(app, /const keys=\{\"SafeLink\":\"safeLink\",\"QR Shield\":\"qr\",\"QR image\":\"qrImage\"\}/);
  assert.match(app, /if\(key&&latest\)reportData\[key\]=latest/);
  assert.match(app, /selectedMediaFile=mediaPicker\.files\?\.\[0\]\|\|null;beginReport\(\);/);
});

test("the report provides an explicit new-check action that clears previous input and media preview", () => {
  const report = html.match(/<section class="screen" id="report"[\s\S]*?<\/section>/)?.[0] || "";
  assert.match(report, /id="startNewCheckButton"/);
  assert.match(report, /data-en="Start a new check" data-ar="بدء فحص جديد"/);
  assert.match(app, /startNewCheckButton/);
  assert.match(app, /selectedMediaFile=null;analyzeButton\.disabled=true/);
  assert.match(app, /mediaPreview"\)\.replaceChildren\(\)/);
  assert.match(app, /go\("home"\)/);
});

test("local-media-only evidence reports omit the empty YouTube section heading", () => {
  assert.match(app, /if\(reportData\.youtube\|\|reportData\.youtubeError\)lines\.push\("","YOUTUBE"\)/);
  assert.doesNotMatch(app, /"Generated:",\s*meta\.createdAt,\s*"",\s*"YOUTUBE"/);
});

test("home screen places available checks and media review cards before the latest evidence report button", () => {
  const home = html.match(/<section class="screen" id="home"[\s\S]*?<\/section>/)?.[0] || "";
  const available = home.indexOf('data-ar="الفحوص المتاحة"');
  const youtube = home.indexOf('data-go="youtube"');
  const media = home.indexOf('data-ar="مراجعة الصور والفيديو"');
  const report = home.indexOf('id="homeReportButton"');
  assert.ok(available >= 0 && youtube > available && media > youtube && report > media,
    "available checks, YouTube and image/video cards must appear above the latest report button");
});

test("home screen omits the large limitations note and exposes limitations under About", () => {
  const home = html.match(/<section class="screen" id="home"[\s\S]*?<\/section>/)?.[0] || "";
  const about = html.match(/<section class="screen" id="about"[\s\S]*?<\/section>/)?.[0] || "";
  assert.doesNotMatch(home, /Important limits: VIRIFIXO|حدود مهمة/);
  assert.match(html, /data-go="about"[^>]*data-en="About VIRIFIXO"/);
  assert.match(about, /does not currently scan the device for viruses/);
  assert.match(about, /لا يفحص VIRIFIXO الجهاز حالياً/);
});
