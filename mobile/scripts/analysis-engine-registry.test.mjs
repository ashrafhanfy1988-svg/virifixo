import test from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import fs from "node:fs";
import path from "node:path";
const require=createRequire(import.meta.url);
const registry=require("../www/analysis-engine-registry.js");

test("unconnected AI, malware and C2PA checks remain NOT_TESTED",()=>{
 const report=registry.buildReport();
 for(const id of ["ai_media_detection","malware_scan","c2pa_provenance"])assert.equal(report.checks.find(x=>x.id===id).status,"NOT_TESTED");
 assert.equal(report.outcome,"PARTIAL_REVIEW");
});
test("SafeLink no-flags result is not represented as safe",()=>{
 const check=registry.buildReport({url:"https://example.com/article"}).checks.find(x=>x.id==="safe_link");
 assert.equal(check.status,"NO_OBVIOUS_FLAGS");assert.match(check.summary,/No obvious indicators/);
 assert.doesNotMatch(check.summary,/safe|secure|clean/i);assert.ok(check.limitations.some(x=>/does not prove/i.test(x)));
});
test("SafeLink warning indicators promote review without claiming malware",()=>{
 const report=registry.buildReport({url:"http://bit.ly/login?next=https%3A%2F%2Fevil.example"});
 const check=report.checks.find(x=>x.id==="safe_link");
 assert.equal(check.status,"HIGH_RISK_INDICATORS");assert.equal(report.outcome,"REVIEW_REQUIRED");
 assert.doesNotMatch(check.summary,/malware detected|virus detected/i);
});
test("QR analysis output is privacy-safe and does not open the destination",()=>{
 const check=registry.buildReport({qrPayload:"https://paypa1.example.com/login?token=secret-value"}).checks.find(x=>x.id==="qr_shield");
 assert.equal(check.status,"HIGH_RISK_INDICATORS");assert.doesNotMatch(JSON.stringify(check),/secret-value/);
 assert.ok(check.limitations.some(x=>/No DNS/i.test(x)));
});
test("document review preserves measured-only and not-verified states",()=>{
 const bytes=new TextEncoder().encode("image-placeholder"),file={type:"image/jpeg",size:bytes.length,arrayBuffer:async()=>bytes.buffer};
 const check=registry.buildReport({document:{file,dimensions:{width:640,height:480},metadata:{Model:"Example"},selection:{country:"SA",authority:"unknown",documentType:"passport"}}}).checks.find(x=>x.id==="document_verification");
 assert.equal(check.status,"PARTIAL_REVIEW");
 assert.ok(check.evidence.checks.some(x=>x.status==="MEASURED_ONLY"));
 assert.ok(check.evidence.checks.some(x=>x.status==="NOT_VERIFIED"));
});
test("missing inputs remain NOT_TESTED",()=>{
 const checks=registry.buildReport({url:"",qrPayload:"",document:null}).checks;
 for(const id of ["safe_link","qr_shield","document_verification"])assert.equal(checks.find(x=>x.id===id).status,"NOT_TESTED");
});
test("invalid SafeLink input returns ERROR rather than a clean result",()=>{
 const report=registry.buildReport({url:"javascript:alert(1)"});
 assert.equal(report.checks.find(x=>x.id==="safe_link").status,"ERROR");assert.equal(report.outcome,"INCOMPLETE");
});

test("Android web assets bundle the shared document engine and load scripts in dependency order",()=>{
 const root=path.resolve(new URL("..",import.meta.url).pathname);
 const mobileRoot=path.join(root,"www","document-verification");
 const sharedRoot=path.resolve(root,"..","shared","document-verification");
 assert.equal(fs.readFileSync(path.join(mobileRoot,"engine.js"),"utf8").toString(),fs.readFileSync(path.join(sharedRoot,"engine.js"),"utf8").toString());
 assert.equal(fs.readFileSync(path.join(mobileRoot,"profiles.js"),"utf8").toString(),fs.readFileSync(path.join(sharedRoot,"profiles.js"),"utf8").toString());
 const html=fs.readFileSync(path.join(root,"www","index.html"),"utf8");
 assert.ok(html.includes('src="document-verification/profiles.js"'));
 assert.ok(html.includes('src="document-verification/engine.js"'));
 assert.ok(html.includes('src="analysis-engine-registry.js"'));
});


test("sensitive QR payloads require review and never expose secret values",()=>{
 const wifi=registry.buildReport({qrPayload:"WIFI:T:WPA;S:HomeNetwork;P:private-password;;"}).checks.find(x=>x.id==="qr_shield");
 assert.equal(wifi.status,"REVIEW_REQUIRED");
 assert.doesNotMatch(JSON.stringify(wifi),/private-password/);
 const token=registry.buildReport({qrPayload:"https://example.com/callback?access_token=secret-token"}).checks.find(x=>x.id==="qr_shield");
 assert.equal(token.status,"REVIEW_REQUIRED");
 assert.equal(registry.buildReport({qrPayload:"https://example.com/callback?access_token=secret-token"}).outcome,"REVIEW_REQUIRED");
 assert.doesNotMatch(JSON.stringify(token),/secret-token/);
});

test("invalid or rejected QR payloads never become no-obvious-flags",()=>{
 const check=registry.buildReport({qrPayload:"x".repeat(4097)}).checks.find(x=>x.id==="qr_shield");
 assert.equal(check.status,"ERROR");
});


test("each new analysis starts an isolated report snapshot",()=>{
 const app=fs.readFileSync(path.resolve(new URL("../www/app.js",import.meta.url).pathname),"utf8");
 assert.match(app,/function beginFreshReport\(keep=null\)/);
 assert.match(app,/const preserved=new Set\(Array\.isArray\(keep\)\?keep:keep\?\[keep\]:\[\]\)/);
 assert.match(app,/qrFromImage\?\["qr","qrImage"\]/);
 const security=fs.readFileSync(path.resolve(new URL("../www/security-tools.js",import.meta.url).pathname),"utf8");
 assert.match(security,/VIRIFIXOQrImageReviewPending=true/);
 assert.match(app,/beginReport\(\);\s*persistYoutubeReport\(\)/);
 assert.match(app,/beginFreshReport\(keep\)/);
 assert.match(app,/beginFreshReport\(\);reportData\.media=null/);
 assert.match(app,/beginFreshReport\(\);reportData\.youtubeError=null/);
 assert.match(app,/reportData\.qrImage\|\|registryHasChecks/);
});

test("choosing a new local media file clears any previous report before analysis",()=>{
 const app=fs.readFileSync(path.resolve(new URL("../www/app.js",import.meta.url).pathname),"utf8");
 assert.match(app,/mediaPicker\.addEventListener\("change",\(\)=>\{\s*beginFreshReport\(\);selectedMediaFile=mediaPicker\.files\?\.\[0\]\|\|null;renderReport\(\);/);
});

test("unified engine checks are visible in the report and risk statuses affect the summary",()=>{
 const app=fs.readFileSync(path.resolve(new URL("../www/app.js",import.meta.url).pathname),"utf8");
 assert.match(app,/Unified engine checks/);
 assert.match(app,/AI-generated \/ manipulated detection/);
 assert.match(app,/Virus \/ malware scan/);
 assert.match(app,/C2PA source provenance/);
 assert.match(app,/registryRisk=.*HIGH_RISK_INDICATORS.*REVIEW_REQUIRED.*ACTION_REQUIRED.*MANIFEST_INVALID.*MANIFEST_PRESENT_UNTRUSTED/);
 assert.match(app,/hasRisk\|\|registryRisk/);
});

test("unified report offers print or PDF and isolates the report in print layout",()=>{
 const app=fs.readFileSync(path.resolve(new URL("../www/app.js",import.meta.url).pathname),"utf8");
 const html=fs.readFileSync(path.resolve(new URL("../www/index.html",import.meta.url).pathname),"utf8");
 assert.match(html,/id="printUnifiedReport"/);
 assert.match(html,/Print \/ Save as PDF/);
 assert.match(html,/@media print/);
 assert.match(html,/#report,\#report \*/);
 assert.match(app,/getElementById\("printUnifiedReport"\)\.addEventListener\("click"/);
 assert.match(app,/window\.print\(\)/);
 assert.match(app,/Save report instead/);
 assert.ok(!html.includes("#report .note{display:none!important}"));
 assert.ok(html.includes("#report details:not([open]) > :not(summary){display:block!important}"));
 assert.ok(html.includes("#report .note{background:#fff!important;color:#111!important;border:1px solid #bbb!important}"));
});


test("YouTube errors do not mask local engine-registry evidence",()=>{
 const app=fs.readFileSync(path.resolve(new URL("../www/app.js",import.meta.url).pathname),"utf8");
 assert.ok(app.includes("const registryHasChecks=Array.isArray(reportData.engineRegistry?.checks)&&reportData.engineRegistry.checks.length>0;"));
 assert.ok(app.includes("||registryHasChecks);"));
 assert.ok(app.includes("&&!registryHasChecks;"));
 assert.ok(app.includes('"INCONCLUSIVE","MANIFEST_INVALID","MANIFEST_PRESENT_UNTRUSTED"'));
});

test("local video review does not extract or display frame samples",()=>{
 const app=fs.readFileSync(path.resolve(new URL("../www/app.js",import.meta.url).pathname),"utf8");
 const html=fs.readFileSync(path.resolve(new URL("../www/index.html",import.meta.url).pathname),"utf8");
 assert.doesNotMatch(app,/sampleVideoFrames|waitForVideoEvent|videoFrames|frameGrid/);
 assert.match(app,/Video frame extraction: NOT PERFORMED/);
 assert.doesNotMatch(html,/videoFrames|frameGrid|Video frame samples|five video-frame samples/);
 assert.match(html,/No frame extraction, malware scan or AI manipulation detection is performed/);
});

test("report screen provides New Check and clears the previous snapshot before returning to Start",()=>{
 const html=fs.readFileSync(path.resolve(new URL("../www/index.html",import.meta.url).pathname),"utf8");
 const app=fs.readFileSync(path.resolve(new URL("../www/app.js",import.meta.url).pathname),"utf8");
 assert.match(html,/id="newCheckFromReport"[^>]*data-en="New Check"[^>]*data-ar="فحص جديد"/);
 assert.match(app,/function clearCurrentReportSnapshot\(\)/);
 assert.match(app,/function clearCurrentReportSnapshot\(\)\{\s*cancelYoutubeRequest\(\);/);
 assert.match(app,/document\.getElementById\("newCheckFromReport"\)\.addEventListener\("click",\(\)=>\{\s*clearCurrentReportSnapshot\(\);go\("home"\);/);
 assert.match(app,/localStorage\.removeItem\(REPORT_STORAGE_KEY\)/);
 assert.match(app,/reportData\.youtube=null;reportData\.youtubeError=null;reportData\.meta=null;reportData\.media=null;reportData\.safeLink=null;reportData\.qr=null;reportData\.qrImage=null;reportData\.engineRegistry=null/);
});

test("Android navigation uses a compact start, report and menu bar with separate information screens",()=>{
 const html=fs.readFileSync(path.resolve(new URL("../www/index.html",import.meta.url).pathname),"utf8");
 const app=fs.readFileSync(path.resolve(new URL("../www/app.js",import.meta.url).pathname),"utf8");
 const nav=html.match(/<nav aria-label="Main navigation">([\s\S]*?)<\/nav>/);
 assert.ok(nav,"main navigation exists");
 assert.equal((nav[1].match(/data-go=/g)||[]).length,3,"bottom navigation has exactly three destinations");
 for(const id of ["home","report","settings","about","privacy","terms","reviewGuide","youtube","media","safelink","qr"])assert.match(html,new RegExp('id="'+id+'"'));
 for(const id of ["about","privacy","terms","reviewGuide"])assert.match(html,new RegExp('data-go="'+id+'"'));
 assert.match(html,/id="settingsShortcut"[^>]*>☰<\/button>/);
 assert.doesNotMatch(html,/<nav[\s\S]*?data-go="account"/);
 assert.match(app,/function go\(id\)/);
 assert.match(app,/document\.getElementById\("settingsShortcut"\)\.addEventListener\("click",\(\)=>go\("settings"\)\)/);
 assert.match(html,/Start a Check/);
});

test("scoped media checks do not include URL, QR or document engines",()=>{
 const report=registry.buildReport({kind:"media"});
 assert.deepEqual(report.checks.map(x=>x.id),["ai_media_detection","malware_scan","c2pa_provenance"]);
});
test("scoped SafeLink checks do not include media, QR or document engines",()=>{
 const report=registry.buildReport({kind:"url",url:"https://example.com"});
 assert.deepEqual(report.checks.map(x=>x.id),["safe_link"]);
});
test("scoped QR checks do not include unrelated engines",()=>{
 const report=registry.buildReport({kind:"qr",qrPayload:"https://example.com"});
 assert.deepEqual(report.checks.map(x=>x.id),["qr_shield"]);
});
test("YouTube report states key unperformed checks without unrelated social-link or file-hash boilerplate",()=>{
 const app=fs.readFileSync(path.resolve(new URL("../www/app.js",import.meta.url).pathname),"utf8");
 assert.match(app,/Not performed: malware scan, AI video analysis, and channel\/account compromise check/);
 assert.match(app,/Video content was not fetched or visually analyzed/);
 const start=app.indexOf("function buildCheckReportText");
 const end=app.indexOf("document.getElementById(\"createCheckReport\")",start);
 const report=app.slice(start,end);
 assert.doesNotMatch(report,/Shared Reels\/social links|SHA-256 identifies exact file bytes/);
});

test("report summary is visually prioritized and does not label partial checks as safe",()=>{
 const app=fs.readFileSync(path.resolve(new URL("../www/app.js",import.meta.url).pathname),"utf8");
 const html=fs.readFileSync(path.resolve(new URL("../www/index.html",import.meta.url).pathname),"utf8");
 assert.match(app,/summary\.className="status report-summary "\+\(!hasChecks\|\|onlyError\?"state-neutral":warning\?"state-warning":"state-partial"\)/);
 assert.match(app,/PARTIAL CHECK — NO SAFETY CERTIFICATE/);
 assert.match(html,/\.report-summary strong\{[^}]*font-size:23px/);
});
test("text report includes only relevant sections and removes the long generic pending-check list",()=>{
 const app=fs.readFileSync(path.resolve(new URL("../www/app.js",import.meta.url).pathname),"utf8");
 assert.match(app,/YOUTUBE — PUBLIC METADATA/);
 assert.match(app,/RELEVANT ENGINE CHECKS/);
 assert.doesNotMatch(app,/Independent fact-checking: NOT PERFORMED/);
});
