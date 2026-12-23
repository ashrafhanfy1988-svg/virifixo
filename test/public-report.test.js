"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { webcrypto } = require("node:crypto");

const html = fs.readFileSync(path.join(__dirname, "../public/index.html"), "utf8");
const scriptStart = html.indexOf("<script>");
const scriptEnd = html.indexOf("</script>", scriptStart);
const script = html.slice(scriptStart + 8, scriptEnd);
assert.ok(scriptStart >= 0 && scriptEnd > scriptStart, "public app inline script must exist");
new Function(script);

const helperStart = script.indexOf("function sha256Meaning()");
const helperEnd = script.indexOf("// Decode HTML entities", helperStart);
assert.ok(helperStart >= 0 && helperEnd > helperStart, "SHA-256 helper must exist");
const sha256File = new Function(script.slice(helperStart, helperEnd) + "; return sha256File;")();

test("image reports include a unique report identifier", () => {
  assert.ok(script.includes("function createReportId()"));
  assert.ok(script.includes('"Report ID | رقم التقرير": createReportId()'));
});

test("public image report uses per-field automatic bidi direction and isolates the digest", () => {
  assert.ok(script.includes('item.dir = "auto"'));
  assert.ok(script.includes('strong.dir = "auto"'));
  assert.ok(script.includes('span.dir = key.includes("SHA-256") ? "ltr" : "auto"'));
  assert.ok(html.includes("unicode-bidi:plaintext"));
});

test("public image report prints only the report and waits for afterprint cleanup", () => {
  assert.ok(html.includes('id="printImageReport"'));
  assert.ok(html.includes('id="saveImagePdf"'));
  assert.ok(html.includes("body.print-image-report .container > :not(#imageResult)"));
  assert.ok(script.includes('window.addEventListener("afterprint"'));
  assert.ok(!script.includes('setTimeout(() => document.body.classList.remove("print-image-report")'));
});

test("SHA-256 helper matches the standard known digest for abc", async () => {
  if (!globalThis.crypto) Object.defineProperty(globalThis, "crypto", { value: webcrypto, configurable: true });
  const bytes = Uint8Array.from([0x61, 0x62, 0x63]);
  const digest = await sha256File({ arrayBuffer: async () => bytes.buffer });
  assert.equal(digest, "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad");
});

test("image and video workflows both fingerprint the exact selected file bytes", () => {
  assert.ok(script.includes('"SHA-256 | بصمة الملف": selectedMediaSha256'));
  assert.ok(script.includes("selectedMediaSha256 = await sha256File(selectedImageFile)"));
  assert.ok(script.includes("selectedMediaSha256 = await sha256File(selectedMediaFile)"));
  assert.ok(script.includes("Exact selected file bytes"));
  assert.ok(script.includes("لا يثبت الأصالة أو المؤلف أو المصدر"));
});


test("video report is concise and keeps only user-relevant evidence", () => {
  assert.ok(html.includes('id="videoResult"'));
  assert.ok(html.includes('id="videoReportSummary"'));
  assert.ok(html.includes('id="videoRiskSummary"'));
  assert.ok(html.includes('id="videoReportFields"'));
  assert.ok(script.includes("function buildVideoVerificationReport(file, duration)"));
  assert.ok(script.includes('"Report ID | رقم التقرير": createReportId()'));
  assert.ok(script.includes('"SHA-256 | بصمة الملف": selectedMediaSha256'));
  assert.ok(script.includes('"Hash scope | نطاق البصمة"'));
  assert.ok(script.includes('$("videoReportTime").textContent = "Report date'));
  assert.doesNotMatch(html, /Video Verification Report|File details and SHA-256 fingerprint are shown below/);
  const videoStart = script.indexOf("function buildVideoVerificationReport");
  const videoEnd = script.indexOf("// Copy bilingual reports", videoStart);
  const videoReport = script.slice(videoStart, videoEnd);
  assert.doesNotMatch(videoReport, /"File Name \\| اسم الملف"|"File Type \\| نوع الملف"|"File Size \\| حجم الملف"|"Last Modified|"Video Duration|"Video Dimensions/);
});

test("video report explicitly discloses unperformed checks and does not extract frames", () => {
  assert.match(script, /AI-generated media: NOT TESTED/);
  assert.match(script, /Virus\/malware scan: NOT PERFORMED/);
  assert.match(script, /Composite\/manipulated imagery: NOT TESTED/);
  assert.match(script, /Hidden links in video\/description: NOT TESTED/);
  assert.match(script, /Device\/account compromise: NOT CHECKED/);
  assert.doesNotMatch(html, /videoReportFrames|frame-card/);
  assert.doesNotMatch(script, /frames\.forEach|canvas\.toDataURL|sampleVideoFrames/);
});

test("video report supports print and PDF through a report-only print view", () => {
  assert.ok(html.includes('id="printVideoReport"'));
  assert.ok(html.includes('id="saveVideoPdf"'));
  assert.ok(html.includes("body.print-video-report .container > :not(#videoResult)"));
  assert.ok(script.includes("function printVideoVerificationReport()"));
  assert.ok(script.includes('window.addEventListener("afterprint"'));
});

test("video report is cleared when a new file is selected or the workflow is reset", () => {
  assert.ok(script.includes('$("videoResult").style.display = "none"'));
  assert.ok(script.includes('$("videoReportFields").replaceChildren()'));
  assert.ok(script.includes('buildVideoVerificationReport(selectedMediaFile, video.duration)'));
});

test("video report puts the practical status and next action before risk details", () => {
  assert.ok(html.includes('id="videoReportSummary"'));
  assert.ok(script.includes("Status: INSUFFICIENT CHECKS"));
  assert.ok(script.includes("verify the original source"));
  assert.ok(script.includes('const riskSummary = $("videoRiskSummary")'));
});

test("image and video reports expose dedicated bilingual copy controls", () => {
  assert.ok(html.includes('id="copyImageReport"'));
  assert.ok(html.includes('id="copyVideoReport"'));
  assert.ok(html.includes('id="imageCopyStatus"'));
  assert.ok(html.includes('id="videoCopyStatus"'));
  assert.ok(script.includes('copyVerificationReport("videoResult", "videoCopyStatus")'));
  assert.ok(script.includes('copyVerificationReport("imageResult", "imageCopyStatus")'));
});

test("report clipboard export includes plain text, rich HTML, and Unicode bidi isolation", () => {
  assert.ok(script.includes("function reportClipboardContent(reportElement)"));
  assert.ok(script.includes('"\\u2068" + value + "\\u2069"'));
  assert.ok(script.includes('"text/plain;charset=utf-8"'));
  assert.ok(script.includes('"text/html;charset=utf-8"'));
  assert.ok(script.includes('node.setAttribute("dir", "auto")'));
  assert.ok(script.includes("unicodeBidi = \"plaintext\""));
  assert.ok(script.includes("navigator.clipboard.writeText(plainText)"));
  assert.ok(script.includes('document.execCommand("copy")'));
});

const rootHtml = fs.readFileSync(path.join(__dirname, "../index.html"), "utf8");
test("root landing page retains a complete, syntactically valid inline script", () => {
  const start = rootHtml.indexOf("<script>");
  const end = rootHtml.indexOf("</script>", start);
  assert.ok(start >= 0 && end > start, "root page inline script must be complete");
  new Function(rootHtml.slice(start + 8, end));
  assert.ok(rootHtml.trimEnd().endsWith("</html>"), "root page closing HTML tag must be present");
  assert.ok(rootHtml.includes('id="captureFrames"'), "root page video frame control must remain present");
});


test("local media picker supports drag-and-drop and keyboard-accessible file selection", () => {
  assert.ok(html.includes('id="fileDropZone"'));
  assert.ok(html.includes('id="chooseMediaFile"'));
  assert.ok(html.includes('id="mediaAnalysisPanel"'));
  assert.ok(script.includes('document.addEventListener("drop"'));
  assert.ok(script.includes('document.addEventListener("dragover"'));
  assert.ok(script.includes('isExternalFileDrag(event)'));
  assert.ok(script.includes('target.closest("#mediaAnalysisPanel")'));
  assert.ok(script.includes('handleSelectedMediaFile(file)'));
  assert.ok(script.includes('fileDropZone.addEventListener("keydown"'));
  assert.ok(script.includes('handleSelectedMediaFile(file)'));
  assert.ok(script.includes('handleSelectedMediaFile(event.target.files[0])'));
});

test("TikTok and Facebook link helper validates URLs without claiming to download or analyze video", () => {
  assert.ok(html.includes('id="socialVideoUrl"'));
  assert.ok(html.includes('id="prepareSocialLink"'));
  assert.ok(script.includes('host.endsWith(".tiktok.com")'));
  assert.ok(script.includes('host.endsWith(".facebook.com")'));
  assert.ok(script.includes("has not downloaded or analyzed the video"));
});

test("rejected local media files do not clear the previous valid selection state", () => {
  const handlerStart = script.indexOf("async function handleSelectedMediaFile(file)");
  const handlerEnd = script.indexOf('$("file").addEventListener("change"', handlerStart);
  const handler = script.slice(handlerStart, handlerEnd);
  assert.ok(handler.indexOf('if (!isImage && !isVideo)') < handler.indexOf("selectedMediaFile = null"));
  assert.ok(handler.indexOf("file.size > 500 * 1024 * 1024") < handler.indexOf("selectedMediaFile = null"));
  assert.ok(handler.includes("previous valid selection, if any, is unchanged"));
});

test("EXIF controls are shown only for image selections, not video selections", () => {
  assert.ok(html.includes('id="exifPanel"'));
  assert.ok(html.includes('class="panel hidden" id="exifPanel"'));
  assert.ok(script.includes('$("exifPanel").classList.toggle("hidden", !isImage)'));
});

test("local media workflow presents one visible file picker instead of duplicate picker buttons", () => {
  assert.ok(html.includes('id="file" type="file"'));
  assert.ok(!html.includes('id="chooseMediaFile"'));
  assert.ok(!script.includes('$("chooseMediaFile")'));
});


test("public page keeps one concise About description and removes duplicated feature explanations", () => {
  assert.equal(html.split("<summary>PROJECT DETAILS | تفاصيل المشروع</summary>").length - 1, 1);
  assert.ok(html.includes("Project Information | معلومات المشروع"));
  assert.ok(!html.includes("<summary>ABOUT VIRIFIXO | عن VIRIFIXO</summary>"));
  assert.ok(!html.includes("ABOUT THE PLATFORM"));
  assert.ok(html.includes("Local image preview, available EXIF metadata, and SHA-256 file fingerprint."));
  assert.ok(!html.includes("VIRIFIXO combines initial review tools with an organized interface"));
  assert.ok(!html.includes("Investment &amp; Growth | استثمار وتوسع"));
  assert.ok(!html.includes("VIRIFIXO 5.5"));
  assert.ok(html.includes("Licensing, Partnerships &amp; Acquisition | التراخيص والشراكات والاستحواذ"));
});

test("roadmap and business model navigation anchors remain available after content simplification", () => {
  assert.ok(html.includes('id="about-project"'));
  assert.ok(html.includes('id="roadmap"'));
  assert.ok(html.includes('id="business-model"'));
});
