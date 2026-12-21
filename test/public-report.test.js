"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { webcrypto } = require("node:crypto");

const html = fs.readFileSync(path.join(__dirname, "../public/index.html"), "utf8");
const script = [...html.matchAll(/<script(?:\\s[^>]*)?>([\\s\\S]*?)<\\/script>/gi)]
  .map(match => match[1]).find(value => value.trim());
assert.ok(script, "public app inline script must exist");
new Function(script);

const helperStart = script.indexOf("function sha256Meaning()");
const helperEnd = script.indexOf("// Decode HTML entities", helperStart);
assert.ok(helperStart >= 0 && helperEnd > helperStart, "SHA-256 helper must exist");
const sha256File = new Function(script.slice(helperStart, helperEnd) + "; return sha256File;")();

test("public image report uses per-field automatic bidi direction and isolates the digest", () => {
  assert.match(script, /item\\.dir = "auto"/);
  assert.match(script, /strong\\.dir = "auto"/);
  assert.match(script, /span\\.dir = key\\.includes\\("SHA-256"\\) \\? "ltr" : "auto"/);
  assert.match(html, /unicode-bidi:plaintext/);
});

test("public image report prints only the report and waits for afterprint cleanup", () => {
  assert.match(html, /id="printImageReport"/);
  assert.match(html, /id="saveImagePdf"/);
  assert.match(html, /body\\.print-image-report \\.container > :not\\(#imageResult\\)/);
  assert.match(script, /window\\.addEventListener\\("afterprint"/);
  assert.doesNotMatch(script, /setTimeout\\(\\(\\) => document\\.body\\.classList\\.remove\\("print-image-report"\\)/);
});

test("SHA-256 helper matches the standard known digest for abc", async () => {
  if (!globalThis.crypto) Object.defineProperty(globalThis, "crypto", { value: webcrypto, configurable: true });
  const bytes = Uint8Array.from([0x61, 0x62, 0x63]);
  const digest = await sha256File({ arrayBuffer: async () => bytes.buffer });
  assert.equal(digest, "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad");
});

test("image and video workflows both fingerprint the exact selected file bytes", () => {
  assert.match(script, /"SHA-256 \\| بصمة الملف": selectedMediaSha256/);
  assert.match(script, /selectedMediaSha256 = await sha256File\\(selectedImageFile\\)/);
  assert.match(script, /selectedMediaSha256 = await sha256File\\(selectedMediaFile\\)/);
  assert.match(script, /Exact selected file bytes/);
  assert.match(script, /لا يثبت الأصالة أو المؤلف أو المصدر/);
});
