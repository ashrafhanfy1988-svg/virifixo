import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";

const html = fs.readFileSync(new URL("../www/index.html", import.meta.url), "utf8");
const home = html.match(/<section class="screen" id="home">([\s\S]*?)<\/section>/)?.[1] || "";

test("main navigation targets an existing screen for every tab", () => {
  const navStart = html.indexOf("<nav");
  const navEnd = html.indexOf("</nav>", navStart);
  assert.ok(navStart >= 0 && navEnd > navStart, "main navigation should exist");
  const nav = html.slice(navStart, navEnd + 6);
  const targets = [...nav.matchAll(/data-go="([^"]+)"/g)].map(match => match[1]);
  for (const target of targets) {
    assert.ok(html.includes('<section class="screen" id="' + target + '"'), "missing screen for " + target);
  }
});

test("home keeps all core review paths visible without claiming completed scans", () => {
  assert.ok(home, "home screen should exist");
  assert.match(html, /class="header-actions"[\s\S]*?data-go="report"/);
  assert.match(home, /data-go="youtube"/);
  assert.match(home, /data-go="media"/);
  assert.match(home, /data-go="safelink"/);
  assert.match(home, /data-go="security"/);
  assert.match(home, /data-go="qr"/);
  assert.match(home, /no destination scan/i);
  assert.match(home, /no account-compromise scan/i);
  assert.match(html, /id="youtubeReportShortcut"[^>]*data-go="report"/);
});

test("home explains that link and account paths are limited or manual", () => {
  assert.match(home, /Limited URL-text indicators; no destination scan/);
  assert.match(home, /Manual checklist; no account-compromise scan/);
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


test("the initial report clearly says no check has been run", () => {
  assert.match(app, /NO CHECK HAS BEEN RUN YET/);
  assert.match(app, /لم يتم إجراء أي فحص بعد/);
  assert.doesNotMatch(app, /READY WHEN YOU ARE/);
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
  const report = html.match(/<section class="screen" id="report"[\s\S]*?<\/section>/)?.[0] || "";
  assert.match(report, /id="newCheckButton"/);
  assert.match(report, /＋ New check/);
  assert.match(report, /＋ فحص جديد/);
  assert.match(app, /newCheckButton.*?cancelYoutubeRequest\(\)/s);
  assert.match(app, /reportData\.youtube=null;reportData\.youtubeError=null;reportData\.media=null;reportData\.safeLink=null;reportData\.qr=null;reportData\.qrImage=null;reportData\.meta=null/);
  assert.match(app, /mediaPicker\.value="";selectedMediaFile=null/);
  assert.match(app, /go\("home"\)/);
});

test("limited link checks and unverified source metadata never receive a green safe status", () => {
  assert.match(app, /verdictTone="unknown";/);
  assert.match(app, /const safetyTone=dangerVerdict\?"danger":warningVerdict\?"warning":"unknown";/);
  assert.match(app, /tone:"unknown",state:sourceState/);
});

test("starting YouTube, local-media or shared analysis isolates the new report", () => {
  assert.match(app, /function beginReport\(kind\)\{\s*if\(kind\)\{\s*for\(const key of Object\.keys\(reportData\)\)\{if\(key!=="meta"\)reportData\[key\]=null;\}\s*persistYoutubeReport\(\);/);
  assert.match(app, /beginReport\("youtube"\);reportData\.youtubeError=null;/);
  assert.match(app, /beginReport\("media"\);reportData\.media=null;/);
  assert.match(app, /virifixo:analysis-complete[\s\S]*?beginReport\("analysis"\)/);
});
