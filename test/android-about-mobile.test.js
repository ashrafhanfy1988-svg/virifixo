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
const scriptMatch = html.match(/<script>([\\s\\S]*?)<\\/script>/);
assert.ok(scriptMatch, "Inline app script must exist");
const script = scriptMatch[1];

test("About is reachable from the app header without adding another bottom-navigation tab", () => {
  assert.match(header, /data-go="about"/);
  assert.match(header, /data-en="About" data-ar="عن المشروع"/);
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
  assert.match(aboutMarkup, /NOT TESTED|no external reputation or antivirus scan/);
});

test("About accurately discloses that this Android prototype only validates YouTube URL format", () => {
  assert.match(aboutMarkup, /YouTube currently validates URL format only/);
  assert.match(aboutMarkup, /no live YouTube API verification is performed/);
});

test("About navigation uses the existing screen router and has no external side effects", () => {
  assert.match(script, /document\.querySelectorAll\("\\[data-go\\]"\)\.forEach/);
  assert.match(script, /function go\(id\)/);
  assert.doesNotMatch(aboutMarkup, /href="https?:|window\.open|fetch\s*\(|XMLHttpRequest/);
});

test("About content is bilingual and has a route back to the home screen", () => {
  assert.match(aboutMarkup, /data-ar=/);
  assert.match(aboutMarkup, /data-en="Back to home" data-ar="العودة للرئيسية"/);
});
