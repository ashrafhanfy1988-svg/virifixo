import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const app = readFileSync(new URL("../www/app.js", import.meta.url), "utf8");
const html = readFileSync(new URL("../www/index.html", import.meta.url), "utf8");
const website = readFileSync(new URL("../../public/index.html", import.meta.url), "utf8");

test("YouTube-only report leads with the actual scope of the check", () => {
  assert.match(app, /PUBLIC VIDEO METADATA ONLY — SAFETY AND AUTHENTICITY NOT VERIFIED/);
  assert.match(app, /does not scan the video or link for malware, or detect AI edits/);
  assert.match(app, /PUBLIC CHANNEL DETAILS ONLY — ACCOUNT OWNERSHIP NOT VERIFIED/);
});

test("the first result separates the seven user-facing evidence categories", () => {
  for (const key of ["audio", "visual", "ai", "malware", "link", "intrusion", "source"]) {
    assert.match(app, new RegExp(`key:"${key}"`));
    assert.match(html, new RegExp(`data-category="${key}"`));
  }
  assert.match(app, /NOT ANALYZED/);
  assert.match(app, /NOT SCANNED/);
  assert.match(app, /NO OBVIOUS FLAGS — LIMITED CHECK/);
  assert.match(app, /QR DECODED — LINK NOT CHECKED/);
});

test("local image and video reports never imply antivirus or AI analysis", () => {
  assert.match(app, /AI-generation \/ manipulation analysis: .*Detectra image classifier screened sampled frames only; not a dedicated face-deepfake detector/);
  assert.match(app, /Malware scan: NOT PERFORMED/);
  assert.match(app, /Audio analysis: NOT PERFORMED/);
  assert.match(app, /reportData.mediaKind=file.type.startsWith\("image\/"\)/);
});

test("source card presents public publisher facts with explicit ownership limits", () => {
  assert.match(app, /Published by: /);
  assert.match(app, /Published on: /);
  assert.match(app, /Public platform details do not prove account ownership or original authorship/);
});

test("first-view cards show category and status, with concise public publisher facts only", () => {
  assert.match(app, /card\.append\(label,state\)/);
  assert.match(app, /card\.dataset\.detail=item\.detail/);
  assert.match(app, /summary:sourceSummary/);
  assert.match(app, /if\(item\.summary\)\{const summaryLine=document\.createElement\("small"\)/);
  assert.match(app, /Published by: /);
  assert.match(app, /Published: /);
  assert.match(app, /Core result explanations/);
  assert.match(app, /const detail=card\.dataset\.detail/);
  const report = html.match(/<section class="screen" id="report"[\s\S]*?<\/section>/)?.[0] || "";
  assert.doesNotMatch(report, /data-category="audio"[\s\S]*?<small>/);
});

test("exported report begins with the same core result categories before detailed evidence", () => {
  assert.match(app, /tr\("CORE RESULTS",[\s\S]*?\),\s*\.\.\.coreResults,\s*"",\s*tr\("DETAILED EVIDENCE"/);
  assert.match(app, /document\.querySelectorAll\("#safetyStatusCards \.safety-status-card"\)/);
});


test("each new check clears stale results from other media and security sections", () => {
  assert.match(app, /function clearReportExcept\(keep\)/);
  assert.match(app, /clearReportExcept\("youtube"\);beginReport\(\)/);
  assert.match(app, /clearReportExcept\("media"\);beginReport\(\)/);
  assert.match(app, /source==="SafeLink"\?"safeLink":source==="QR Shield"\?\["qr","qrImage"\]:source==="QR image"\?"qrImage":null/);
  assert.match(app, /Account compromise is not checked or monitored/);
  assert.match(app, /HACKER \/ ACCOUNT \/ DEVICE INTRUSION/);
  assert.match(app, /الهاكر \/ اختراق الحساب أو الجهاز/);
  assert.match(html, /data-en="HACKER \/ ACCOUNT \/ DEVICE INTRUSION" data-ar="الهاكر \/ اختراق الحساب أو الجهاز"/);
});

test("limited URL and QR checks are not described as antivirus or destination verification", () => {
  assert.match(app, /A URL-text review is not a virus scan/);
  assert.match(app, /Destination reputation and page contents were not scanned/);
  assert.match(app, /No URL or QR security review has been run for this report/);
});


test("local image and video reports do not contain an empty YouTube evidence section", () => {
  assert.match(app, /if\(reportData\.youtube\|\|reportData\.youtubeError\)lines\.push\("",tr\("YOUTUBE","يوتيوب"\)\);/);
  assert.doesNotMatch(app, /"Generated:",\s*meta\.createdAt,\s*"",\s*"YOUTUBE"/);
});


test("local image reports omit unrelated link, channel, and social-video checks", () => {
  assert.match(app, /const visibleItems=mediaOnly\?items\.filter\(item=>item\.key!==\"link\"&&\(localKind!==\"image\"\|\|item\.key!==\"audio\"\)\):items/);
  assert.match(app, /Local file metadata review completed; image content was not analyzed/);
  assert.match(app, /Only the selected file metadata and supported embedded provenance were reviewed locally/);
  assert.match(app, /const localImageOnly=mediaOnly&&reportData\.mediaKind===\"image\"/);
  assert.match(app, /AI-generated image detection: NOT ANALYZED/);
  assert.match(app, /Image authenticity and original authorship: NOT ESTABLISHED/);
  assert.match(app, /\.\.\.\(mediaOnly\?\[\]:\[/);
});


test("local video reports use video-specific pending checks rather than image-only wording", () => {
  assert.match(app, /const localVideoOnly=mediaOnly&&reportData\.mediaKind===\"video\"/);
  assert.match(app, /Audio \/ synthetic speech analysis: NOT PERFORMED/);
  assert.match(app, /AI-generated video \/ visual manipulation detection: NOT ANALYZED/);
  assert.match(app, /Video authenticity and original authorship: NOT ESTABLISHED/);
});


test("local image report shows image, malware, and source only; it omits audio and link categories", () => {
  assert.match(app, /if\(mediaOnly&&localKind===\"image\"\)\{const visual=visibleItems\.find\(item=>item\.key===\"visual\"\);if\(visual\)visual\.label=tr\(\"IMAGE\",\"الصورة\"\);\}/);
  assert.match(app, /item\.key!==\"audio\"/);
  assert.match(app, /item\.key!==\"link\"/);
});


test("report timestamps distinguish scan start, scan completion, report creation, and PDF export", () => {
  assert.match(app, /scanStartedAt:iso,scanCompletedAt:null,reportCreatedAt:null,pdfExportStartedAt:null,pdfExportCompletedAt:null/);
  assert.match(app, /function completeReport\(checkedAt\)/);
  assert.match(app, /function formatReportTimestamp\(value\)/);
  assert.match(app, /Scan started at:/);
  assert.match(app, /Scan completed at:/);
  assert.match(app, /Report created at:/);
  assert.match(app, /PDF export started at:/);
  assert.match(app, /PDF export completed at:/);
  assert.match(app, /meta\.pdfExportCompletedAt=new Date\(\)\.toISOString\(\)/);
  assert.doesNotMatch(app, /"Generated:",\s*meta\.createdAt/);
});


test("report timestamps are formatted in the device local time zone", () => {
  assert.match(app, /timeZoneName:"short"/);
  assert.match(app, /lang==="ar"\?"ar-SA":"en-GB"/);
});


test("local image reports list only image-relevant pending checks", () => {
  assert.match(app, /localImageOnly[\s\S]*?AI-generated image detection: NOT ANALYZED[\s\S]*?Image authenticity and original authorship: NOT ESTABLISHED/);
  assert.match(app, /const notPerformed=localImageOnly\s*\?\[/);
});

test("local video reports list audio and video-relevant pending checks", () => {
  assert.match(app, /localVideoOnly[\s\S]*?Audio \/ synthetic speech analysis: NOT PERFORMED[\s\S]*?Video authenticity and original authorship: NOT ESTABLISHED/);
});

test("EXIF embedded dates are explicitly described as unverified", () => {
  assert.match(app, /EXIF observations \(unverified metadata; embedded dates do not prove capture date\)/);
  assert.match(app, /EXIF date\/time is device-supplied metadata and was not independently verified as the original capture date/);
});


test("website YouTube and local image reports show explicit virus, hacker, AI, and source statuses", () => {
  assert.match(website, /function renderSecuritySummary\(containerId, kind, isChannel = false\)/);
  assert.match(website, /VIRUSES \/ MALWARE \| الفيروسات والبرمجيات الضارة/);
  assert.match(website, /HACKER \/ INTRUSION \| الهاكر والاختراق/);
  assert.match(website, /NOT SCANNED \| لم يتم الفحص/);
  assert.match(website, /NOT CHECKED \| لم يتم الفحص/);
  assert.match(website, /PUBLIC METADATA ONLY \| بيانات عامة فقط/);
  assert.match(website, /renderSecuritySummary\("reportSecuritySummary", "youtube"/);
  assert.match(website, /renderSecuritySummary\("imageSecuritySummary", "image"\)/);
  assert.match(website, /function buildImageVerificationReport\(file, exifReadSucceeded = true, c2pa = null, aiImage = null\)/);
  assert.match(website, /EXIF analysis failed; no metadata conclusion was drawn/);
  assert.match(website, /buildImageVerificationReport\(selectedImageFile, ok, c2paResult, aiImageResult\)/);
  assert.match(website, /Report ready — retry EXIF/);
  assert.match(website, /function clearYoutubeReport\(\)/);
  assert.match(website, /function clearLocalMediaReport\(\)/);
  assert.match(website, /clearYoutubeReport\(\);[\s\S]*?if \(currentFileURL\) URL\.revokeObjectURL/);
  assert.match(website, /clearLocalMediaReport\(\);[\s\S]*?const button = \$\("verify"\)/);
});

test("website local video can create a report with video-specific pending checks", () => {
  assert.match(website, /function buildVideoVerificationReport\(file, aiVideo = null\)/);
  assert.match(website, /renderSecuritySummary\("imageSecuritySummary", "video"\)/);
  assert.match(website, /Create Video Report \| إنشاء تقرير الفيديو/);
  assert.match(website, /selectedVideoMetadata = \{duration:video\.duration,width:video\.videoWidth,height:video\.videoHeight\}/);
  assert.match(website, /The selected video's audio track was not analyzed/);
  assert.match(website, /The video was previewed locally; its full visual content was not analyzed/);
});

test("website inline JavaScript parses without executing browser code", () => {
  const scripts = [...website.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi)]
    .map(match => match[1]).filter(script => script.trim());
  assert.ok(scripts.length > 0, "expected an inline website script");
  assert.doesNotThrow(() => new Function(scripts[scripts.length - 1]));
});


test("YouTube report snapshots are memory-only and are not persisted", () => {
  assert.doesNotMatch(app, /localStorage|sessionStorage|REPORT_STORAGE_KEY|persistYoutubeReport/);
});


test("report names publisher, public Facebook page, and publicly listed phone separately", () => {
  assert.match(app, /Publisher \/ public account name:/);
  assert.match(app, /Public Facebook page\/profile:/);
  assert.match(app, /Public business\/contact phone:/);
  assert.match(app, /NOT FOUND OR NOT VERIFIED/);
  assert.match(app, /PUBLISHER \/ PUBLIC FACEBOOK \/ PHONE/);
});

test("website YouTube report suppresses raw IDs, counts, duration and full descriptions",()=>{
 assert.match(website,/reportEntries = Object\.entries\(data\)\.filter/);
 assert.match(website,/video description\|tags\|category\|thumbnail url/);
 assert.doesNotMatch(website,/Object\.entries\(data\)\.forEach/);
});

test("first result distinguishes Detectra screening from antivirus and full authenticity checks", () => {
  assert.match(app, /FILE REVIEW \+ AI IMAGE SCREENING — MALWARE AND FULL AUTHENTICITY NOT VERIFIED/);
  assert.match(app, /FILE REVIEW \+ VIDEO-FRAME AI SCREENING — MALWARE AND DEEPFAKE NOT VERIFIED/);
  assert.match(app, /Detectra screened this still image locally for AI-generation signals/);
  assert.match(app, /Detectra screened sampled video frames only/);
  assert.match(app, /No antivirus scan or full authenticity check was performed/);
});

test("video evidence details show Detectra screening when it actually ran", () => {
  assert.match(app, /const videoAiScreeningSummary=reportData\.aiVideo\?\.performed/);
  assert.match(app, /Detectra v3 sampled-frame screening:/);
  assert.match(app, /not a dedicated video deepfake detector/);
  assert.match(app, /:videoAiScreeningSummary/);
});

test("video-frame thumbnails and the old five-frame preview panel are absent", () => {
  assert.doesNotMatch(app, /sampleVideoFrames|videoFrames|frameGrid/);
  assert.doesNotMatch(html, /id="videoFrames"|id="frameGrid"|Video frame samples/);
  assert.doesNotMatch(website, /Preview five video frames|five local preview samples/);
  assert.match(website, /no frame thumbnails are generated or displayed/);
});
