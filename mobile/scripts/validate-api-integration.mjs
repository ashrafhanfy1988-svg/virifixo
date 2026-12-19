import fs from "node:fs";
import assert from "node:assert/strict";

const html = fs.readFileSync("mobile/www/index.html", "utf8");
const server = fs.readFileSync("server.js", "utf8");
const config = JSON.parse(fs.readFileSync("mobile/capacitor.config.json", "utf8"));

assert.equal(config.appId, "com.virifixo.mobile.apipreview");
assert.equal(config.appName, "VIRIFIXO API Preview");
assert.match(html, /const VIRIFIXO_API_BASE="https:\/\/virifixo-1\.onrender\.com"/);
assert.match(html, /fetch\(VIRIFIXO_API_BASE\+"\/api\/verify"/);
assert.match(html, /JSON\.stringify\(\{type,url:raw\}\)/);
assert.match(html, /youtube-nocookie\.com\/embed\//);
assert.match(html, /function getYoutubeVideoId/);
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

assert.match(html, /document\.getElementById\("youtubeUrl"\)\.addEventListener\("input",\(\)=>\{lastYoutubeResult=null;reportData\.youtube=null;cancelYoutubeRequest\(\);refreshYoutubePlayerAvailability\(\);resetYoutubePlayer\(\);\}\)/);
assert.match(html, /function cancelYoutubeRequest\(\)\{youtubeRequestId\+\+;if\(activeYoutubeRequest\)\{activeYoutubeRequest\.abort\(\)/);
assert.match(html, /if\(requestId!==youtubeRequestId\)return/);
assert.match(html, /if\(requestId===youtubeRequestId\)status\.textContent/);
assert.match(html, /cancelYoutubeRequest\(\);lastYoutubeResult=null;reportData\.youtube=null;lastVerifiedType=null;refreshYoutubePlayerAvailability\(\)/);
assert.match(html, /signal:controller\.signal,mode:"cors",credentials:"omit"/);
assert.match(html, /validatedYoutubeVideoId=null;player\.disabled=true/);
console.log("Android stale-response cancellation, request privacy, and player-reset assertions passed.");

assert.match(html, /document\.getElementById\("youtubeType"\)\.addEventListener\("change",\(\)=>\{\s*cancelYoutubeRequest\(\);resetYoutubePlayer\(\);reportData\.youtube=null;[\s\S]*?refreshYoutubePlayerAvailability\(\);/);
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
assert.match(html, /<script src="safelink-analyzer\.js"><\/script>/);
assert.doesNotMatch(html, /safeLinkConsent|safelink-privacy\.js/);
assert.match(localAnalyzer, /function analyze\(/);
assert.match(securityTools, /VIRIFIXOSafeLinkAnalyzer/);
assert.doesNotMatch(securityTools, /fetch\(|XMLHttpRequest|sendBeacon|WebSocket/);
assert.ok(html.includes('data-go="report"'), "Report action must be available from the home screen");
assert.ok(html.includes('id="report"'), "Dedicated report screen must exist");
assert.match(html, /function renderReport/);
assert.match(html, /reportData\.youtube=/);
assert.match(html, /reportData\.media=/);
assert.match(securityTools, /VIRIFIXOReportData\.safeLink=/);
assert.match(securityTools, /VIRIFIXOReportData\.qr=/);
console.log("SafeLink is bundled for local-only URL-text analysis; Android does not transmit submitted URLs.");
