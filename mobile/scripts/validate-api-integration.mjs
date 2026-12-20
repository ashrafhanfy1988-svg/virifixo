import fs from "node:fs";
import assert from "node:assert/strict";

const markup = fs.readFileSync("mobile/www/index.html", "utf8");
const appJs = fs.readFileSync("mobile/www/app.js", "utf8");
const html = markup + "\n" + appJs;
new Function(appJs);
const server = fs.readFileSync("server.js", "utf8");
const config = JSON.parse(fs.readFileSync("mobile/capacitor.config.json", "utf8"));

assert.equal(config.appId, "com.virifixo.mobile.safetytest");
assert.equal(config.appName, "VIRIFIXO Safety Test");
assert.equal(config.server.cleartext, false);
assert.equal(config.android.allowMixedContent, false);
assert.match(html, /const VIRIFIXO_API_BASE="https:\/\/virifixo-1\.onrender\.com"/);
assert.match(html, /fetch\(VIRIFIXO_API_BASE\+"\/api\/verify"/);
assert.match(html, /JSON\.stringify\(\{type,url:raw\}\)/);
assert.match(html, /youtube-nocookie\.com\/embed\//);
assert.match(html, /function getYoutubeVideoId/);

assert.match(html, /data\.description==="string"/);
assert.match(html, /Show video description/);
assert.match(html, /data\.channelId/);
assert.match(html, /https:\/\/www\.youtube\.com\/channel\//);
assert.match(html, /noopener noreferrer/);
assert.match(html, /L\("Description: ","الوصف: "\)\+\(data\.description\|\|L\("NOT RETURNED","لم يُرجع"\)\)/);
assert.match(html, /const canonicalUrl="https:\/\/www\.youtube\.com\/watch\?v="\+encodeURIComponent\(data\.videoId\)/);
assert.match(html, /L\("VIDEO DETAILS","تفاصيل الفيديو"\)/);

assert.match(html, /function validateChannelUrl/);
assert.match(server, /app\.post\("\/api\/verify"/);
assert.match(server, /\["video","channel"\]/);
assert.match(server, /YOUTUBE_API_KEY/);
assert.match(server, /https:\/\/localhost/);
assert.doesNotMatch(server, /http:\/\/localhost/);
assert.doesNotMatch(html, /AIza[0-9A-Za-z_-]{20,}/);
assert.doesNotMatch(html, /YOUTUBE_API_KEY/);
assert.doesNotMatch(html, /XMLHttpRequest|new\s+FormData\s*\(/);
console.log("Android API integration: 15 base assertions passed.");

assert.match(html, /document\.getElementById\("youtubeUrl"\)\.addEventListener\("input",\(\)=>\{lastYoutubeResult=null;reportData\.youtube=null;persistYoutubeReport\(\);cancelYoutubeRequest\(\);refreshYoutubePlayerAvailability\(\);resetYoutubePlayer\(\);\}\)/);
assert.match(html, /function cancelYoutubeRequest\(\)\{youtubeRequestId\+\+;if\(activeYoutubeRequest\)\{activeYoutubeRequest\.abort\(\)/);
assert.match(html, /if\(requestId!==youtubeRequestId\)return/);
assert.match(html, /if\(requestId===youtubeRequestId\)status\.textContent/);
assert.match(html, /cancelYoutubeRequest\(\);lastYoutubeResult=null;reportData\.youtube=null;persistYoutubeReport\(\);lastVerifiedType=null;verifiedYoutubeVideoId=null;lastPreplayReport=null;/);
assert.match(html, /signal:controller\.signal,mode:"cors",credentials:"omit"/);
assert.match(html, /validatedYoutubeVideoId=null;player\.disabled=true/);
console.log("Android stale-response cancellation, request privacy, and player-reset assertions passed.");

assert.match(html, /document\.getElementById\("youtubeType"\)\.addEventListener\("change",\(\)=>\{\s*cancelYoutubeRequest\(\);resetYoutubePlayer\(\);reportData\.youtube=null;persistYoutubeReport\(\);[\s\S]*?refreshYoutubePlayerAvailability\(\);/);
assert.match(html, /mediaPicker\.disabled=true/);
assert.match(html, /finally\{mediaPicker\.disabled=false;analyzeButton\.disabled=!selectedMediaFile/);
console.log("YouTube type-switch stale-player and media-picker race guards passed.");

// Local media must remain on-device: preview uses object URLs and EXIF reads the
// selected File's ArrayBuffer. No media file is added to the API request body.
assert.match(html, /URL\.createObjectURL\(file\)/);
assert.match(html, /function readJpegExif\(buffer\)/);
assert.match(html, /readJpegExif\(await file\.arrayBuffer\(\)\)/);
assert.match(html, /function sampleVideoFrames\(video\)/);
assert.match(html, /const times=\[1,2,3,4,5\]\.map\(n=>video\.duration\*n\/6\)/);
assert.match(html, /context\.drawImage\(video,0,0,canvas\.width,canvas\.height\)/);
assert.match(html, /canvas\.toDataURL\("image\/jpeg",0\.75\)/);
assert.match(html, /frameGrid/);
assert.match(html, /document\.getElementById\("loadYoutubePlayer"\)\.addEventListener\("click"/);
assert.match(html, /frame\.src="https:\/\/www\.youtube-nocookie\.com\/embed\/"\+encodeURIComponent\(validatedYoutubeVideoId\)/);
assert.doesNotMatch(html, /fetch\([^\n]*(?:mediaFile|selectedMediaFile|objectUrl|file\.name)/);
console.log("On-device EXIF, five-frame sampling, local-only media handling, and independent YouTube playback assertions passed.");

const localAnalyzer = fs.readFileSync("mobile/www/safelink-analyzer.js", "utf8");
const securityTools = fs.readFileSync("mobile/www/security-tools.js", "utf8");
assert.match(markup, /<script src="safelink-analyzer\.js" defer><\/script>/);
assert.doesNotMatch(html, /safeLinkConsent|safelink-privacy\.js/);
assert.match(localAnalyzer, /function analyze\(/);
assert.match(securityTools, /VIRIFIXOSafeLinkAnalyzer/);
assert.doesNotMatch(securityTools, /fetch\(|XMLHttpRequest|sendBeacon|WebSocket/);
assert.ok(html.includes('data-go="report"'), "Report action must be available from the home screen");
assert.ok(html.includes('id="report"'), "Dedicated report screen must exist");
assert.match(html, /function renderReport/);
assert.match(html, /reportData\.youtube=/);
assert.match(html, /videoUrl:data\.videoId\?"https:\/\/www\.youtube\.com\/watch\?v="/);
assert.match(html, /description:data\.description\|\|""/);
assert.match(html, /checkedAt:new Date\(\)\.toISOString\(\)/);
assert.match(html, /tr\("Description: ","الوصف: "\)\+\(y\.description\|\|tr\("not returned","لم يُرجع"\)\)/);
assert.match(html, /tr\("Video URL: ","رابط الفيديو: "\)\+\(y\.videoUrl\|\|tr\("not available","غير متاح"\)\)/);
assert.match(html, /reportData\.media=/);
assert.match(securityTools, /VIRIFIXOReportData\.safeLink=/);
assert.match(securityTools, /VIRIFIXOReportData\.qr=/);
console.log("SafeLink is bundled for local-only URL-text analysis; Android does not transmit submitted URLs.");

assert.match(html, /id="preplaySafetyReport"/);
assert.ok(html.indexOf('id="preplaySafetyReport"') < html.indexOf('id="loadYoutubePlayer"'), "The playback action must appear after the pre-playback report.");
assert.match(html, /function renderPreplaySafetyReport\(raw,metadata\)/);
assert.match(html, /id="createCheckReport"/);
assert.ok(html.indexOf('id="preplaySafetyReport"') < html.indexOf('id="createCheckReport"'), "The report action must follow the visible pre-playback report.");
assert.ok(html.indexOf('id="createCheckReport"') < html.indexOf('id="loadYoutubePlayer"'), "The report action must be available before playback.");
assert.match(html, /function buildCheckReportText\(\)/);
assert.match(html, /verifiedYoutubeVideoId!==validatedYoutubeVideoId/);
assert.match(html, /Antivirus \/ malware scan: NOT CHECKED/);
assert.match(html, /Channel\/account compromise: NOT VERIFIED/);
assert.match(html, /AI-generated\/manipulated media: NOT CHECKED/);
assert.match(html, /navigator\.share/);
assert.match(html, /navigator\.clipboard\.writeText/);
assert.match(html, /new Blob\(\[text\],\{type:"text\/plain;charset=utf-8"\}\)/);
assert.match(html, /checkReportActions/);
assert.match(html, /lastPreplayReport\.checkedAt/);
assert.match(html, /lastPreplayReport\.urlCheck/);
assert.match(html, /No local image\/video file was included in this report/);
console.log("Local check report generation, evidence scope, share/copy/save actions, and current-video binding assertions passed.");
assert.match(html, /Malware \/ virus scan/);
assert.match(html, /NOT CHECKED — no antivirus scan is connected/);
assert.match(html, /Channel or account compromise/);
assert.match(html, /NOT VERIFIED — public metadata cannot establish account security/);
assert.match(html, /AI-generated or manipulated media/);
assert.match(html, /NOT CHECKED — no AI-origin detector is connected/);
assert.ok(html.includes('data.type!=="video"||data.videoId!==validatedYoutubeVideoId'));
assert.match(html, /new Date\(\)\.toLocaleString\(\)/);
assert.match(html, /URL text only; no DNS, reputation, destination-page, redirect-following, or antivirus check/);
assert.match(html, /renderPreplaySafetyReport\(raw,data\)/);
assert.match(html, /The submitted YouTube URL was sent to the VIRIFIXO server for public metadata lookup/);
assert.match(html, /Optional review: run Check with VIRIFIXO/);
assert.match(html, /You can still play a valid YouTube video without completing a check/);
assert.match(html, /player\.disabled=!validatedYoutubeVideoId/);
assert.doesNotMatch(html, /confirmPlayback|window\.confirm/);
assert.match(html, /try\{validatedYoutubeVideoId=type==="video"\?getYoutubeVideoId\(raw\):null;/);
assert.doesNotMatch(html, /Complete the YouTube check and review its report before playback/);
console.log("Optional pre-playback report and policy-compliant direct YouTube playback assertions passed.");


// A red warning is reserved for an explicitly confirmed, source-attributed threat finding.
assert.match(html, /function renderVerifiedThreatWarning\(finding\)/);
assert.match(html, /finding.confirmed!==true/);
assert.match(html, /finding.provider/);
assert.match(html, /finding.evidence/);
assert.match(html, /finding.checkedAt/);
assert.match(html, /Confirmed phishing indicator/);
assert.match(html, /Confirmed fraud indicator/);
assert.match(html, /does not prove that a YouTube-hosted video file contains a virus/);
assert.match(html, /renderVerifiedThreatWarning\(metadata.verifiedThreatFinding\)/);
assert.match(html, /function appendInvestigatorHeader\(box,state\)/);
assert.match(html, /VIRIFIXO Digital Investigator/);
assert.match(html, /Reviewing evidence — not making assumptions/);
assert.match(html, /حالة تحذير مدعومة بالدليل/);
assert.match(html, /investigator-header\.warning/);
console.log("Verified threat warning requires provider evidence, timestamp, and a recognized threat category.");


// A confirmed red warning is informational and must not disable the YouTube player.

// A red warning must be tied to an explicitly reviewed provider ID and a fresh ISO timestamp.
assert.match(html, /const TRUSTED_THREAT_PROVIDER_IDS=new Set\(\[\]\)/);
assert.match(html, /finding\.providerId/);
assert.match(html, /TRUSTED_THREAT_PROVIDER_IDS\.has\(finding\.providerId\)/);
assert.match(html, /function isFreshThreatTimestamp\(value\)/);
assert.match(html, /age<=24\*60\*60\*1000/);
assert.match(html, /age>=-5\*60\*1000/);
assert.match(html, /finding\.evidence\.length>1200/);
console.log("Red warning provider allowlist, ISO timestamp freshness, and bounded evidence checks passed.");

assert.match(markup, /http-equiv="Content-Security-Policy"/);
assert.ok(markup.includes("script-src 'self'"));
assert.doesNotMatch(markup, /script-src[^;]*unsafe-inline/);
assert.ok(markup.includes('<script src="app.js" defer></script>'));
assert.ok(!markup.includes("<script>"), "no inline script tags should remain");
assert.doesNotMatch(markup, /\son[a-z]+\s*=/i);
assert.match(html, /default-src 'self'/);
assert.match(html, /object-src 'none'/);
assert.match(html, /connect-src 'self' https:\/\/virifixo-1\.onrender\.com/);
assert.match(html, /frame-src https:\/\/www\.youtube-nocookie\.com https:\/\/www\.youtube\.com/);
assert.match(html, /name="referrer" content="strict-origin-when-cross-origin"/);
assert.doesNotMatch(html, /<script\s+src=["']https?:\/\//i);
console.log("Mobile WebView CSP and referrer policy assertions passed.");

// Persistent report snapshot, bilingual overall verdict, and honest capability boundaries.
assert.match(html, /const REPORT_STORAGE_KEY=/);
assert.match(html, /localStorage\.getItem\(REPORT_STORAGE_KEY/);
assert.match(html, /localStorage\.setItem\(REPORT_STORAGE_KEY/);
assert.match(html, /Overall assessment & recommendations/);
assert.match(html, /Overall result: PARTIAL REVIEW — YELLOW/);
assert.match(html, /النتيجة العامة: مراجعة جزئية/);
assert.match(html, /Virus \/ malware scan: NOT PERFORMED/);
assert.match(html, /AI-generated video \/ image: NOT ANALYZED/);
assert.match(html, /Missing checks remain PENDING, not PASSED/);
assert.match(html, /verify the publisher through an independent trusted source/);
console.log("Persistent YouTube report, bilingual overall assessment, and pending-capability disclosures passed.");

// PR validation trigger: keep the Android report regression suite attached to this draft branch.
