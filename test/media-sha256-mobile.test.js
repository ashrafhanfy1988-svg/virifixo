"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const html = fs.readFileSync(path.join(__dirname, "../mobile/www/index.html"), "utf8");
const start = html.indexOf("async function sha256File(file)");
const end = html.indexOf('analyzeButton.addEventListener("click",async()=>{', start);
assert.ok(start >= 0 && end > start, "Local SHA-256 helper must exist");
const helper = html.slice(start, end);

test("SHA-256 uses Web Crypto over the exact selected file bytes", () => {
  assert.match(helper, /crypto\.subtle\.digest\("SHA-256",bytes\)/);
  assert.match(helper, /file\.arrayBuffer\(\)/);
  assert.match(helper, /toString\(16\)\.padStart\(2,"0"\)/);
});

test("SHA-256 is calculated only after the user starts media analysis", () => {
  assert.match(html, /analyzeButton\.addEventListener\("click",async\(\)=>\{/);
  assert.match(html, /await sha256File\(file\)/);
});

test("media report records the fingerprint and its exact-file scope", () => {
  assert.match(html, /sha256Line/);
  assert.match(html, /Hash scope: exact selected file bytes/);
  assert.match(html, /بصمة SHA-256:/);
});

test("hash failure is disclosed instead of being presented as a successful fingerprint", () => {
  assert.match(html, /SHA-256: NOT AVAILABLE/);
  assert.match(html, /catch\(hashError\)/);
});

test("the hash helper performs no network upload or destination request", () => {
  assert.doesNotMatch(helper, /fetch\s*\(|XMLHttpRequest|sendBeacon|WebSocket/);
});

test("SHA-256 matches the standard known digest for the bytes abc", async () => {
  const sha256File = new Function("return (" + helper.trim() + ")")();
  const bytes = new TextEncoder().encode("abc");
  const digest = await sha256File({ arrayBuffer: async () => bytes.buffer });
  assert.equal(digest, "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad");
});

test("QR image scans add a SHA-256 fingerprint for the exact image bytes", () => {
  const qrHandler = html.slice(html.indexOf('document.getElementById("scanQrImage").addEventListener("click"'), html.indexOf('document.getElementById("reviewCreator").addEventListener("click"'));
  assert.match(qrHandler, /await sha256File\(file\)/);
  assert.match(qrHandler, /Hash scope: exact QR image file bytes/);
  assert.match(qrHandler, /SHA-256: NOT AVAILABLE/);
});
