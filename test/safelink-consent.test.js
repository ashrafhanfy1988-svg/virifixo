"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const root = path.join(__dirname, "..");

test("SafeLink discloses API transmission and requires explicit consent before fetch", () => {
  const html = fs.readFileSync(path.join(root, "public/index.html"), "utf8");
  const app = fs.readFileSync(path.join(root, "public/app.js"), "utf8");
  assert.match(html, /id="safeLinkConsent"[^>]*type="checkbox"|type="checkbox"[^>]*id="safeLinkConsent"/);
  assert.match(html, /sent to the VIRIFIXO analysis API hosted on Render/i);
  const guard = app.indexOf('if (!("safeLinkConsent" in window.document && $("safeLinkConsent").checked))');
  const fetchCall = app.indexOf("const response = await fetch(endpoint", guard);
  assert.ok(guard >= 0, "consent guard must exist");
  assert.ok(fetchCall > guard, "consent guard must appear before network transmission");
  const guardBody = app.slice(guard, fetchCall);
  assert.match(guardBody, /No request was sent/);
});

test("QR Shield interface continues to disclose local-only image and payload handling", () => {
  const html = fs.readFileSync(path.join(root, "public/index.html"), "utf8");
  assert.match(html, /image and decoded content stay in this browser/i);
  assert.match(html, /No camera or server upload is used/i);
});
