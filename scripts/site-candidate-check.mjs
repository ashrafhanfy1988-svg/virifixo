import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { resolve, dirname } from "node:path";
import vm from "node:vm";
import { fileURLToPath } from "node:url";

const root = dirname(fileURLToPath(import.meta.url)) + "/..";
const html = readFileSync(resolve(root, "index.html"), "utf8");
assert.match(html, /<title>VIRIFIXO 6\.0/);
assert.match(html, /id="siteLanguageToggle"/);
assert.match(html, /data-language="en"/);
assert.match(html, /data-language="ar"/);
assert.match(html, /document\.documentElement\.dir=language==="ar"\?"rtl":"ltr"/);
assert.match(html, /data-i18n-/);
assert.match(html, /localStorage\.setItem\(KEY,language\)/);
assert.match(html, /privacy-policy\.html/);
assert.match(html, /terms-of-service\.html/);
assert.match(html, /review-guide\.html/);
assert.match(html, /href="safety-center\/"/);
assert.match(html, /https:\/\/virifixo-1\.onrender\.com/);
assert.match(html, /fetch\(API_BASE\s*\+\s*["']\/api\/verify["']/);
assert.doesNotMatch(html, /YOUTUBE_API_KEY\s*[:=]/);
assert.doesNotMatch(html, /AIza[0-9A-Za-z_-]{30,}/);

for (const path of ["privacy-policy.html", "terms-of-service.html", "review-guide.html"]) {
  assert.ok(existsSync(resolve(root, path)), "Missing website document: " + path);
}

const inlineScripts = [...html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)]
  .filter(([, attrs]) => !/\bsrc\s*=/.test(attrs))
  .map(([, , source], index) => ({ source, index }));
assert.ok(inlineScripts.length > 0, "Expected inline website scripts to validate");
for (const { source, index } of inlineScripts) {
  new vm.Script(source, { filename: "index-inline-" + (index + 1) + ".js" });
}
assert.match(html, /\.lang-en,\.lang-ar\{display:inline\}/);
assert.match(html, /html\[data-language="en"\] \.lang-ar\{display:none!important\}/);
assert.match(html, /html\[data-language="ar"\] \.lang-en\{display:none!important\}/);
assert.match(html, /let original=el\.getAttribute\(storage\)/);

const safetyDir = resolve(root, "safety-center");
const safetyHtml = readFileSync(resolve(safetyDir, "index.html"), "utf8");
const appJs = readFileSync(resolve(safetyDir, "app.js"), "utf8");
const securityTools = readFileSync(resolve(safetyDir, "security-tools.js"), "utf8");
assert.doesNotMatch(safetyHtml, /id="videoFrames"|frameGrid|Video frame samples|video-frame samples/i);
assert.doesNotMatch(appJs, /await\s+sampleVideoFrames\(video\)|five local frame samples|five video-frame samples/i);
assert.match(appJs, /Video frame analysis: NOT PERFORMED/);
assert.match(appJs, /C2PA source provenance: NOT CHECKED in this web build/);
assert.doesNotMatch(appJs, /waitForVideoEvent|sampleVideoFrames|videoFrames|frameGrid/);
assert.match(appJs, /const isCurrent=\(\)=>runId===mediaRunId&&reportData\.meta\?\.id===reportId/);
assert.match(appJs, /youtubeRequestId\+\+/);
assert.match(appJs, /VIRIFIXOCancelQrImageCheck/);
assert.match(appJs, /AI-generated video \/ visual manipulation detection: NOT ANALYZED/);
assert.match(appJs, /No validated AI-video or deepfake detector ran/);
assert.match(appJs, /No validated AI-image detector ran/);
assert.match(appJs, /AI-generated image detection: NOT ANALYZED/);
assert.match(appJs, /item\.dir="auto"/);
assert.match(appJs, /Open full evidence report/);
assert.doesNotMatch(appJs.slice(appJs.indexOf("function renderYoutubeResult(data){"), appJs.indexOf("// No provider is trusted by default.")), /thumbnailUrl|box\.appendChild\(img\)/);
assert.match(appJs, /if\(!keepKeys\.has\("media"\)\)mediaRunId\+\+/);
assert.match(appJs, /source==="QR Shield"\?"qr"/);
assert.match(securityTools, /VIRIFIXOClearReportExcept\("qrImage"\)/);
assert.match(securityTools, /VIRIFIXOClearReportExcept\(null\)/);
assert.match(securityTools, /let qrImageRunId=0/);
assert.match(securityTools, /runId!==qrImageRunId/);
assert.match(securityTools, /finally\{if\(runId===qrImageRunId\)button\.disabled=false;\}/);
assert.match(html, /href="safety-center\/"/);
assert.match(safetyHtml, /connect-src[^"]*https:\/\/virifixo-1\.onrender\.com/);
assert.match(safetyHtml, /id="report"/);
assert.match(safetyHtml, /id="printUnifiedReport"/);
assert.match(safetyHtml, /id="newCheckFromReport"/);
assert.match(appJs, /newCheckFromReport/);
assert.match(appJs, /function resetReportSnapshot\(\)/);
assert.doesNotMatch(safetyHtml, /vendor\/jsQR\.js/);
assert.match(safetyHtml, /If this WebView does not support Barcode Detection, image decoding is unavailable/);
assert.match(appJs, /window\.VIRIFIXOAndroid\.printReport/);
assert.match(appJs, /window\.print\(\)/);
assert.match(appJs, /Browser print dialog opened/);
assert.match(appJs, /The PDF is not confirmed saved until you complete that dialog/);

const scripts = [...safetyHtml.matchAll(/<script\b[^>]*\bsrc=["']([^"']+)["'][^>]*>/gi)].map(m => m[1]);
assert.ok(scripts.includes("app.js"), "Safety Center app.js is not referenced");
for (const src of scripts) {
  const file = resolve(safetyDir, src);
  assert.ok(existsSync(file), "Missing Safety Center asset: " + src);
  new vm.Script(readFileSync(file, "utf8"), { filename: "safety-center/" + src });
}
assert.doesNotMatch(appJs, /YOUTUBE_API_KEY\s*[:=]/);
assert.doesNotMatch(appJs, /AIza[0-9A-Za-z_-]{30,}/);
assert.doesNotMatch(appJs, /localStorage|sessionStorage|REPORT_STORAGE_KEY|persistYoutubeReport/);
assert.ok(appJs.includes("Publisher / public account name:"));
assert.ok(appJs.includes("Public Facebook page/profile:"));
assert.ok(appJs.includes("Public business/contact phone:"));
assert.match(appJs, /NOT FOUND OR NOT VERIFIED/);
assert.ok(appJs.includes("PUBLISHER / PUBLIC FACEBOOK / PHONE"));

console.log("Website candidate checks passed: language mode, local policy links, Safety Center asset graph, JavaScript syntax, PDF print fallback, and server-only YouTube API boundary.");
