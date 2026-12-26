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
