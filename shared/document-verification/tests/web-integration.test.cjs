"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const html = fs.readFileSync(path.resolve(__dirname, "../../../public/index.html"), "utf8");
const rootEngine = fs.readFileSync(path.resolve(__dirname, "../engine.js"), "utf8");
const publicEngine = fs.readFileSync(path.resolve(__dirname, "../../../public/shared/document-verification/engine.js"), "utf8");
const rootProfiles = fs.readFileSync(path.resolve(__dirname, "../profiles.js"), "utf8");
const publicProfiles = fs.readFileSync(path.resolve(__dirname, "../../../public/shared/document-verification/profiles.js"), "utf8");

test("public web assets stay byte-for-byte aligned with shared source", () => {
  assert.equal(publicEngine, rootEngine);
  assert.equal(publicProfiles, rootProfiles);
});

test("web page loads the shared document verification engine", () => {
  assert.match(html, /shared\/document-verification\/profiles\.js/);
  assert.match(html, /shared\/document-verification\/engine\.js/);
});

test("web workflow exposes the optional Saudi tourist eVisa profile and human-review limits", () => {
  assert.match(html, /SA-EVISA-TOURIST-PHOTO-2026-12/);
  assert.match(html, /70–80%/);
  assert.match(html, /Home\\/PhotoSpecifications/);
});

test("web document photo workflow is local and has visible result/status regions", () => {
  assert.match(html, /id="documentPhotoFile"/);
  assert.match(html, /id="reviewDocumentPhoto"/);
  assert.match(html, /id="documentPhotoStatus"/);
  assert.match(html, /id="documentPhotoResult"/);
  assert.match(html, /No upload was made/);
});

test("web adapter does not send selected document photo bytes to an API", () => {
  const adapter = html.slice(html.indexOf('const documentPhotoPicker'), html.lastIndexOf("</script>"));
  assert.match(adapter, /URL\.createObjectURL/);
  assert.doesNotMatch(adapter, /fetch\s*\(/);
  assert.doesNotMatch(adapter, /XMLHttpRequest/);
});
