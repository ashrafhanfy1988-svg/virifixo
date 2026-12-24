"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const html = fs.readFileSync(path.join(__dirname, "../mobile/www/index.html"), "utf8");
const aboutStart = html.indexOf('<section class="screen" id="about"');
const aboutEnd = html.indexOf("</section>", aboutStart);
assert.ok(aboutStart >= 0 && aboutEnd > aboutStart, "About screen must exist");
const aboutMarkup = html.slice(aboutStart, aboutEnd);
const headerStart = html.indexOf("<header>");
const headerEnd = html.indexOf("</header>", headerStart);
assert.ok(headerStart >= 0 && headerEnd > headerStart, "App header must exist");
const header = html.slice(headerStart, headerEnd);
const scriptMatch = html.match(/<script>([\s\S]*?)<\/script>/);
assert.ok(scriptMatch, "Inline app script must exist");
const script = scriptMatch[1];

test("About is reachable from the app header without adding another bottom-navigation tab", () => {
  assert.match(header, /data-go="about"/);
  assert.match(header, /data-en="About" data-ar="عن المشروع"/);
  assert.match(header, /<svg class="about-icon" viewBox="0 0 24 24"/);
  assert.match(header, /<path d="M12 2\.5 20 5\.7/);
  assert.match(header, /<circle cx="11" cy="10\.5" r="3\.1"/);
  const navStart = html.indexOf('<nav aria-label="Main navigation">');
  const navEnd = html.indexOf("</nav>", navStart);
  const nav = html.slice(navStart, navEnd);
  assert.doesNotMatch(nav, /data-go="about"/);
  assert.equal((nav.match(/<button data-go=/g) || []).length, 7);
});

test("About explains the independent project and its evidence-first principle", () => {
  assert.match(aboutMarkup, /About VIRIFIXO/);
  assert.match(aboutMarkup, /Evidence, not assumptions/);
  assert.match(aboutMarkup, /supports human review/);
  assert.match(aboutMarkup, /not affiliated with or endorsed by YouTube, Google, Meta/);
});

test("About separates current prototype capabilities from proposed development", () => {
  assert.match(aboutMarkup, /Current prototype/);
  assert.match(aboutMarkup, /Proposed development/);
  assert.match(aboutMarkup, /SHA-256/);
  assert.match(aboutMarkup, /SafeLink & QR Shield/);
  assert.match(aboutMarkup, /no external reputation or antivirus scan/);
});

test("About accurately discloses that this Android prototype only validates YouTube URL format", () => {
  assert.match(aboutMarkup, /YouTube currently validates URL format only/);
  assert.match(aboutMarkup, /no live YouTube API verification is performed/);
});

test("Evidence report explicitly separates AI, embedded-link, and misleading-image checks as NOT TESTED", () => {
  assert.match(script, /AI-generated content: NOT TESTED/);
  assert.match(script, /Hidden or malicious links in the video\/description: NOT TESTED/);
  assert.match(script, /Misleading, composite, or out-of-context imagery: NOT TESTED/);
  assert.match(script, /risk_review:/);
  assert.match(script, /malware_virus_scan:\{status:"NOT_PERFORMED"/);
  assert.match(script, /Virus\/malware scan: NOT PERFORMED/);
  assert.match(script, /embedded_video_or_description_links:\{status:"NOT_TESTED"/);
  assert.match(script, /device_or_account_compromise:\{status:"NOT_CHECKED"/);
  assert.match(script, /Device\/account compromise: NOT CHECKED/);
});

test("About navigation uses the existing screen router and has no external side effects", () => {
  assert.ok(script.includes('document.querySelectorAll("[data-go]")'));
  assert.match(script, /function go\(id\)/);
  assert.doesNotMatch(aboutMarkup, /href="https?:|window\.open|fetch\s*\(|XMLHttpRequest/);
});


test("local video review reports a concise result without extracting sample frames", () => {
  assert.ok(html.includes('id="mediaFile" type="file" accept="image/*,video/*"'));
  assert.doesNotMatch(html, /sampleVideoFrames|videoFrames|frameGrid|canvas\.toDataURL/);
  assert.match(script, /Video preview is ready locally/);
  assert.match(script, /Local video review: preview is available locally; content analysis was not performed/);
  assert.match(script, /Frame extraction: NOT PERFORMED/);
  assert.match(script, /AI-generated media: NOT TESTED/);
  assert.match(script, /Visual manipulation: NOT TESTED/);
  assert.match(script, /Hidden links in video\/description: NOT TESTED/);
  const videoStart = script.indexOf('}else if(file.type.startsWith("video/")){');
  const videoEnd = script.indexOf('}else{mediaInfo.textContent+=" | Unsupported preview type."', videoStart);
  const videoBranch = script.slice(videoStart, videoEnd);
  assert.doesNotMatch(videoBranch, /"File: "|"Type: "|"Size: |"Video duration: |"Dimensions: /);
});
test("About content is bilingual and has a route back to the home screen", () => {
  assert.match(aboutMarkup, /data-ar=/);
  assert.match(aboutMarkup, /data-en="Back to home" data-ar="العودة للرئيسية"/);
});
