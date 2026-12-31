"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const html = fs.readFileSync(path.join(__dirname, "../mobile/www/index.html"), "utf8");
const creatorStart = html.indexOf('<section class="screen" id="creator"');
const creatorEnd = html.indexOf("</section>", creatorStart);
assert.ok(creatorStart >= 0 && creatorEnd > creatorStart, "Creator screen must exist");
const creatorMarkup = html.slice(creatorStart, creatorEnd);
const scriptMatch = html.match(/<script>([\s\S]*?)<\/script>/);
assert.ok(scriptMatch, "Inline app script must exist");
const script = scriptMatch[1];
const handlerStart = script.indexOf('document.getElementById("reviewCreator").addEventListener("click"');
const handlerEnd = script.indexOf('document.getElementById("validateUrl")', handlerStart);
assert.ok(handlerStart >= 0 && handlerEnd > handlerStart, "Creator submit handler must exist");
const handler = script.slice(handlerStart, handlerEnd);

test("Creator screen exposes public publisher and accountability fields", () => {
  for (const id of ["creatorDisplayName", "creatorPlatform", "creatorProfileUrl", "creatorAvatarUrl", "creatorPostUrl", "creatorPublishedAt", "creatorEvidence", "creatorChannel", "creatorWebsite", "creatorFacebook", "creatorWhatsapp", "creatorPhone", "creatorPublicLocation", "creatorEmail", "creatorConsent", "reviewCreator", "creatorStatus"]) {
    assert.match(creatorMarkup, new RegExp('id="' + id + '"'), "Missing Creator field: " + id);
  }
  assert.match(creatorMarkup, /does not identify a private individual/i);
  assert.match(creatorMarkup, /Publicly listed business location/i);
});

test("Creator form requires explicit consent before accepting details", () => {
  assert.match(handler, /if\(!consent\)/);
  assert.match(handler, /Confirm the submitted details are public or owner-authorized/);
});

test("Creator form validates supported public link domains and contact formats", () => {
  assert.match(handler, /youtube\.com/);
  assert.ok(handler.includes("facebook\\.com"), "Facebook domain allowlist must be present");
  assert.ok(handler.includes("wa\\.me"), "WhatsApp domain allowlist must be present");
  assert.match(handler, /Invalid business phone format/);
  assert.match(handler, /Invalid business email format/);
});

test("Creator form labels submitted information as user-provided and unverified", () => {
  assert.match(handler, /user-provided/i);
  assert.match(handler, /not independently verified/i);
  assert.match(handler, /ownership NOT VERIFIED/);
  assert.match(handler, /publisher attribution NOT VERIFIED/);
  assert.match(handler, /current physical presence NOT VERIFIED/);
  assert.match(handler, /No private identity, private address, private phone number/);
  assert.match(handler, /Do not infer that the account owner created the content/);
});

test("Creator form performs no network calls or automatic navigation", () => {
  assert.doesNotMatch(handler, /\bfetch\s*\(|XMLHttpRequest|WebSocket|sendBeacon|window\.open|location\.href/);
});

test("combined report includes a separate publisher accountability section", () => {
  const reportStart = script.indexOf("function renderReport");
  const reportEnd = script.indexOf("function go(", reportStart);
  assert.ok(reportStart >= 0 && reportEnd > reportStart, "Report renderer must exist");
  const report = script.slice(reportStart, reportEnd);
  assert.match(report, /reportData\.creator/);
  assert.match(report, /Publisher accountability & public evidence/);
  assert.match(report, /No antivirus scan, malware execution analysis, external URL reputation lookup, private data lookup, or external account verification is performed/);
});

test("Creator navigation and Arabic RTL labels are present", () => {
  assert.match(html, /data-go="creator"/);
  assert.match(creatorMarkup, /data-ar=/);
  assert.match(html, /documentElement\.dir=lang==="ar"\?"rtl":"ltr"/);
});
