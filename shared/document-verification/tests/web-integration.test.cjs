"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const html = fs.readFileSync(path.resolve(__dirname, "../../../public/index.html"), "utf8");\nconst rootEngine = fs.readFileSync(path.resolve(__dirname, "../engine.js"), "utf8");\nconst publicEngine = fs.readFileSync(path.resolve(__dirname, "../../../public/shared/document-verification/engine.js"), "utf8");\nconst rootProfiles = fs.readFileSync(path.resolve(__dirname, "../profiles.js"), "utf8");\nconst publicProfiles = fs.readFileSync(path.resolve(__dirname, "../../../public/shared/document-verification/profiles.js"), "utf8");

test("public web assets stay byte-for-byte aligned with shared source", () => {\n  assert.equal(publicEngine, rootEngine);\n  assert.equal(publicProfiles, rootProfiles);\n});\n\ntest("web page loads the shared document verification engine", () => {
  assert.match(html, /shared\/document-verification\/profiles\.js/);
  assert.match(html, /shared\/document-verification\/engine\.js/);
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
