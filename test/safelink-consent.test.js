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
  const guard = app.indexOf('if (!$ ("safeLinkConsent").checked)'.replace("$ ", "$"));
  const fetchCall = app.indexOf("const response = await fetch(endpoint", guard);
  assert.ok(guard >= 0, "consent guard must exist");
  assert.ok(fetchCall > guard, "consent guard must appear before network transmission");
  const guardBody = app.slice(guard, fetchCall);
  assert.match(guardBody, /No request was sent/);
});

test("QR Shield privacy disclosure remains visible alongside SafeLink consent", () => {
  const html = fs.readFileSync(path.join(root, "public/index.html"), "utf8");
  assert.match(html, /QR Shield image and payload review remains local/i);
});
