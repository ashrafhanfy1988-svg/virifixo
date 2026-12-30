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


test("video report has five first-result categories and collapsible bilingual evidence", () => {
  assert.ok(html.includes('id="videoResult"'));
  assert.ok(html.includes('id="videoResultSummary"'));
  assert.ok(html.includes('id="videoEvidenceDisclosure"'));
  assert.ok(html.includes('id="videoReportFields"'));
  assert.ok(!html.includes('id="videoReportFrames"'));
  assert.ok(script.includes("function buildVideoVerificationReport(file, frames, duration, extractionError)"));
  assert.ok(script.includes('"Report ID | رقم التقرير": createReportId()'));
  assert.ok(script.includes('"Video Duration | مدة الفيديو"'));
  assert.ok(script.includes('"Video Dimensions | أبعاد الفيديو"'));
  assert.ok(script.includes('"Sample Frames | الإطارات المستخرجة"'));
  assert.ok(script.includes('renderCoreResultSummary($("videoResultSummary")'));
  assert.ok(script.includes('$("videoReportTime").textContent = "Report generated'));
});

test("video report records sample counts but never embeds frame thumbnails", () => {
  assert.ok(script.includes('"SHA-256 | بصمة الملف": selectedMediaSha256'));
  assert.ok(script.includes('"Hash Scope | نطاق البصمة"'));
  assert.ok(script.includes('frames.length + " / 5'));
  assert.ok(script.includes('$("frames").appendChild(card)'));
  assert.ok(!script.includes('frames.forEach((source, index) =>'));
  const videoStart = html.indexOf('<section class="panel result" id="videoResult"');
  const videoEnd = html.indexOf("</section>", videoStart);
  const videoReport = videoStart >= 0 && videoEnd > videoStart ? html.slice(videoStart, videoEnd + 10) : "";
  assert.ok(!videoReport.includes("frame-grid"));
  assert.ok(!videoReport.includes("videoReportFrames"));
  assert.ok(html.includes("Sample frames are available separately for human review"));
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
  assert.ok(script.includes('buildVideoVerificationReport(selectedMediaFile, extractedFrames, video.duration, frameExtractionError)'));
});


test("video report keeps its concise processing note inside expandable evidence", () => {
  assert.ok(html.includes('id="videoReportSummary"'));
  assert.ok(script.includes("No audio, AI-authenticity, malware, or link-security verdict was performed."));
  assert.ok(script.includes("Review the samples separately and verify the video source independently"));
  assert.ok(html.includes('id="videoEvidenceDisclosure"'));
  assert.ok(html.includes("Sample frames are available separately for human review"));
});

test("EXIF panel is shown only for image selections and hidden for video or reset", () => {
  assert.ok(html.includes('<section class="panel hidden" id="exifPanel">'));
  assert.ok(script.includes('$("exifPanel").classList.toggle("hidden", !isImage)'));
  assert.ok(script.includes('$("exifPanel").classList.add("hidden")'));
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
  assert.ok(script.includes('reportElement.querySelectorAll(".result-status-card")'));
  assert.ok(script.includes('clone.querySelectorAll("details").forEach(node => { node.open = true; })'));
  assert.ok(script.includes('"\\u2068" + value + "\\u2069"'));
  assert.ok(script.includes('"text/plain;charset=utf-8"'));
  assert.ok(script.includes('"text/html;charset=utf-8"'));
  assert.ok(script.includes('node.setAttribute("dir", "auto")'));
  assert.ok(script.includes("unicodeBidi = \"plaintext\""));
  assert.ok(script.includes("navigator.clipboard.writeText(plainText)"));
  assert.ok(script.includes('document.execCommand("copy")'));
});


test("successful image analysis scrolls the generated report into view on mobile", () => {
  assert.ok(script.includes('$("imageResult").scrollIntoView({behavior:"smooth", block:"start"})'));
  assert.ok(!script.includes('$("exifInfo").scrollIntoView({behavior:"smooth", block:"nearest"})'));
});


const imageInspectorStart = script.indexOf("async function inspectImageFileIndicators(file) {");
const imageInspectorEnd = script.indexOf("\nasync function buildImageVerificationReport(file)", imageInspectorStart);
assert.ok(imageInspectorStart >= 0 && imageInspectorEnd > imageInspectorStart, "image indicator inspector must exist");
const inspectImageFileIndicators = new Function(
  "imageExifData",
  "return (" + script.slice(imageInspectorStart, imageInspectorEnd) + ");"
)({});

test("image URL inspection separates recognized metadata hosts from other URLs", async () => {
  const sample = [
    "https://www.w3.org/ns/credentials",
    "https://cv.iptc.org/newscodes/",
    "https://crt-c2pa.ssl.com/manifest",
    "https://ocsp-c2pa.ssl.com/status",
    "https://example.test/inspect",
    "https://w3.org.example.test/not-a-trusted-host",
    "https://evil-w3.org/not-a-trusted-host"
  ].join("\n");
  const bytes = new TextEncoder().encode(sample);
  const result = await inspectImageFileIndicators({
    name: "metadata-fixture.jpg",
    arrayBuffer: async () => bytes.buffer
  });
  assert.equal(result.metadataReferences.length, 4);
  assert.equal(result.urls.length, 3);
  assert.ok(result.urls.some(url => url.includes("example.test")));
  assert.ok(result.urls.some(url => url.includes("w3.org.example.test")));
  assert.ok(result.urls.some(url => url.includes("evil-w3.org")));
});

test("YouTube, image and video reports all lead with five independent result categories", () => {
  for (const id of ["youtubeResultSummary", "imageResultSummary", "videoResultSummary"]) {
    assert.ok(html.includes(`id="${id}"`), id + " must exist");
  }
  for (const key of ["AUDIO", "IMAGE / VIDEO", "VIRUSES / MALWARE", "LINK / PHISHING", "SOURCE / PUBLISHER"]) {
    assert.ok(script.includes(`label:"${key}`), key + " must be represented");
  }
  assert.ok(script.includes("NOT ANALYZED"));
  assert.ok(script.includes("NOT VERIFIED"));
  assert.ok(script.includes("NOT SCANNED"));
  assert.ok(script.includes("NOT CHECKED"));
  assert.ok(script.includes("NOT IDENTIFIED"));
});

test("detailed report evidence is collapsed until requested and expanded for print or standalone view", () => {
  for (const id of ["youtubeEvidenceDisclosure", "imageEvidenceDisclosure", "videoEvidenceDisclosure"]) {
    assert.ok(html.includes(`<details id="${id}"`), id + " must be a details disclosure");
    assert.ok(!html.includes(`<details id="${id}" open`), id + " must start collapsed");
  }
  assert.ok(script.includes('clone.querySelectorAll("details").forEach(element => { element.open = true; })'));
  assert.ok(script.includes('disclosure.open = true'));
  assert.ok(script.includes("function printYoutubeVerificationReport()"));
});

test("YouTube first result includes public publisher, publication date, and source URL", () => {
  assert.ok(script.includes("Published by: "));
  assert.ok(script.includes("Published: "));
  assert.ok(script.includes("Source URL: "));
  assert.ok(script.includes("URL FORMAT ONLY | التحقق من صيغة الرابط فقط"));
  assert.ok(script.includes("No phishing reputation, destination-page, DNS, or antivirus scan was performed."));
});

test("image first result does not confuse local metadata with AI authenticity or malware scanning", () => {
  assert.ok(script.includes('renderCoreResultSummary($("imageResultSummary")'));
  assert.ok(script.includes("NOT VERIFIED. Local text indicators are not an AI-generation"));
  assert.ok(script.includes("NOT SCANNED. This browser feature does not execute or scan the file"));
  assert.ok(script.includes("NOT IDENTIFIED. Local file metadata does not establish a public publisher"));
});

test("video frame samples remain in the human-review area, not in the exported report", () => {
  assert.ok(html.includes('id="frames"'));
  assert.ok(!html.includes('id="videoReportFrames"'));
  assert.ok(!script.includes('gallery.appendChild(card)'));
  assert.ok(script.includes('$("frames").appendChild(card)'));
});

test("new file selection and reset clear first-result cards and close evidence disclosures", () => {
  assert.ok(script.includes('$("videoResultSummary").replaceChildren()'));
  assert.ok(script.includes('$("imageResultSummary").replaceChildren()'));
  assert.ok(script.includes('$("videoEvidenceDisclosure").open = false'));
  assert.ok(script.includes('$("imageEvidenceDisclosure").open = false'));
  assert.ok(script.includes('$("youtubeResultSummary").replaceChildren()'));
  assert.ok(script.includes('$("youtubeEvidenceDisclosure").open = false'));
});
