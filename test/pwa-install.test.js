"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const root = path.resolve(__dirname, "..");
const read = (file) => fs.readFileSync(path.join(root, file), "utf8");

test("PWA manifest is valid and declares a standalone VIRIFIXO app", () => {
  const manifest = JSON.parse(read("public/manifest.webmanifest"));
  assert.equal(manifest.short_name, "VIRIFIXO");
  assert.equal(manifest.display, "standalone");
  assert.equal(manifest.scope, "./");
  assert.ok(manifest.start_url.startsWith("./"));
  assert.ok(Array.isArray(manifest.icons) && manifest.icons.length >= 2);
});

test("manifest icon paths exist and match their declared SVG media type", () => {
  const manifest = JSON.parse(read("public/manifest.webmanifest"));
  for (const icon of manifest.icons) {
    assert.equal(icon.type, "image/svg+xml");
    assert.ok(fs.existsSync(path.join(root, "public", icon.src.replace(/^\.\//, ""))));
  }
});

test("public page links the manifest and bilingual installation panel", () => {
  const html = read("public/index.html");
  assert.match(html, /rel="manifest"\s+href="manifest\.webmanifest"/);
  assert.match(html, /id="installVIRIFIXO"/);
  assert.match(html, /تثبيت VIRIFIXO على الهاتف/);
  assert.match(html, /src="pwa-install\.js"/);
});

test("installer waits for an explicit user click and never attempts silent installation", () => {
  const js = read("public/pwa-install.js");
  assert.match(js, /beforeinstallprompt/);
  assert.match(js, /installButton\.addEventListener\("click"/);
  const clickHandlerIndex = js.indexOf('installButton.addEventListener("click"');
  const promptIndex = js.indexOf("deferredPrompt.prompt()");
  assert.ok(clickHandlerIndex >= 0 && promptIndex > clickHandlerIndex,
    "browser install prompt must only be invoked from the user's click handler");
  assert.doesNotMatch(js, /serviceWorker\.register/);
});
