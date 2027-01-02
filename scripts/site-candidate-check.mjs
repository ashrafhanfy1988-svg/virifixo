import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { resolve, dirname } from "node:path";
import vm from "node:vm";
import { fileURLToPath } from "node:url";

const root = dirname(fileURLToPath(import.meta.url)) + "/..";
const html = readFileSync(resolve(root, "index.html"), "utf8");
assert.match(html, /<title>VIRIFIXO/);
assert.match(html, /id="siteLanguageToggle"/);
assert.match(html, /data-language="en"/);
assert.match(html, /document\.documentElement\.dir=selected==="ar"\?"rtl":"ltr"/);
assert.match(html, /data-en=/);
assert.match(html, /data-ar=/);
assert.match(html, /localStorage\.setItem\(KEY,selected\)/);
assert.match(html, /data-open-screen="about"/);
assert.match(html, /id="aboutScreen"/);
assert.match(html, /Strategic partnership, product integration, licensing or acquisition/i);
assert.match(html, /This is not an investment-funding solicitation/i);
assert.match(html, /href="safety-center\/"/);
assert.match(html, /id="privacyLink"/);
assert.match(html, /id="termsLink"/);
assert.match(html, /id="reviewGuideLink"/);
assert.match(html, /privacy-policy-ar\.html/);
assert.match(html, /terms-of-service-ar\.html/);
assert.match(html, /review-guide-ar\.html/);
assert.doesNotMatch(html, /Source Review\s*\|\s*مراجعة المصادر/);
assert.doesNotMatch(html, /[A-Za-z][^<]{0,100}\|[^<]{0,100}[\u0600-\u06FF]/, "Do not combine Arabic and English labels with a pipe separator.");
assert.doesNotMatch(html, /YOUTUBE_API_KEY\s*[:=]/);
assert.doesNotMatch(html, /AIza[0-9A-Za-z_-]{30,}/);

for (const path of ["privacy-policy.html", "terms-of-service.html", "review-guide.html", "privacy-policy-ar.html", "terms-of-service-ar.html", "review-guide-ar.html"]) {
  assert.ok(existsSync(resolve(root, path)), "Missing website document: " + path);
}
for (const path of ["privacy-policy-ar.html", "terms-of-service-ar.html", "review-guide-ar.html"]) {
  const arabic = readFileSync(resolve(root, path), "utf8");
  assert.match(arabic, /<html lang="ar" dir="rtl">/, "Arabic page must use RTL document direction: " + path);
  assert.match(arabic, /href="[^"]+\.html">English<\/a>/, "Arabic page must link to its English version: " + path);
}

const inlineScripts = [...html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)]
  .filter(([, attrs]) => !/\bsrc\s*=/.test(attrs))
  .map(([, , source], index) => ({ source, index }));
assert.ok(inlineScripts.length > 0, "Expected inline website scripts to validate");
for (const { source, index } of inlineScripts) {
  new vm.Script(source, { filename: "index-inline-" + (index + 1) + ".js" });
}

const safetyDir = resolve(root, "safety-center");
const safetyHtml = readFileSync(resolve(safetyDir, "index.html"), "utf8");
const appJs = readFileSync(resolve(safetyDir, "app.js"), "utf8");
assert.match(safetyHtml, /connect-src[^"]*https:\/\/virifixo-1\.onrender\.com/);
assert.match(safetyHtml, /id="report"/);
assert.match(safetyHtml, /id="language"/);
assert.match(appJs, /document\.documentElement\.dir=lang==="ar"\?"rtl":"ltr"/);
assert.match(safetyHtml, /id="printUnifiedReport"/);
assert.doesNotMatch(safetyHtml, /vendor\/jsQR\.js/);
assert.match(safetyHtml, /If this WebView does not support Barcode Detection, image decoding is unavailable/);
assert.match(appJs, /window\.VIRIFIXOAndroid\.printReport/);
assert.match(appJs, /window\.print\(\)/);
assert.match(appJs, /Browser print dialog opened/);
assert.match(appJs, /The PDF is not confirmed saved until you complete that dialog/);
assert.doesNotMatch(safetyHtml, /five frames sampled|video frame samples|frame-grid/i, "The report preview must not show video frame extraction.");
assert.match(safetyHtml, /C2PA, malware scanning, AI detection and video-frame analysis are not performed in this web preview/i);
assert.match(appJs, /status:"NOT_CHECKED"/, "Unavailable web-only C2PA must be reported as not checked.");
assert.doesNotMatch(appJs, /sampleVideoFrames|videoFrames|frameGrid|canvas\.toDataURL/);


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
assert.match(appJs, /NOT SCANNED/);
assert.match(appJs, /NOT VERIFIED/);
assert.match(appJs, /NOT CHECKED/);

console.log("Website candidate checks passed: compact Settings-style home, single-language RTL/LTR mode, complete Arabic policy/guide pages, About/partnership disclosures, Safety Center asset graph, PDF print fallback, and server-only YouTube API boundary.");
