"use strict";
const test=require("node:test");
const assert=require("node:assert/strict");
const registry=require("../public/verification-engine-registry.js");

test("missing inputs never become positive safety results",()=>{
 const r=registry.buildReport();
 for(const id of ["url_phishing","qr_payload"])assert.equal(r.checks.find(x=>x.id===id).status,"NOT_CHECKED");
 for(const id of ["ai_media_detection","malware_scan","c2pa_provenance"])assert.equal(r.checks.find(x=>x.id===id).status,"NOT_TESTED");
 assert.equal(r.recommendation,"CHECKS_INCOMPLETE");
});
test("ordinary HTTPS URL reports only no obvious URL-text flags",()=>{
 const c=registry.safeLink("https://example.com/news");
 assert.equal(c.status,"NO_OBVIOUS_FLAGS");
 assert.match(c.limitations.join(" "),/does not prove|do not prove|not prove/i);
 assert.equal(c.privacyMode,"local");
});
test("URL indicators require caution but do not claim confirmed malware",()=>{
 const c=registry.safeLink("http://bit.ly/login?next=https%3A%2F%2Fevil.example");
 assert.equal(c.status,"RISK_INDICATORS");
 assert.doesNotMatch(c.summary,/virus|malware detected|confirmed phishing/i);
});
test("private destinations are rejected without contacting them",()=>{
 const c=registry.safeLink("http://127.0.0.1/admin");
 assert.equal(c.status,"NOT_CHECKED");
});
test("QR token values are not exposed in report evidence",()=>{
 const c=registry.qrShield("https://paypa1.example.com/login?access_token=do-not-leak");
 assert.equal(c.status,"RISK_INDICATORS");
 assert.doesNotMatch(JSON.stringify(c),/do-not-leak/);
});
test("QR payload is analyzed as text and never auto-opened",()=>{
 const c=registry.qrShield("https://example.com/path");
 assert.equal(c.domain,"qr");
 assert.match(c.limitations.join(" "),/No DNS/);
});
test("report recommendation remains incomplete while critical engines are absent",()=>{
 const r=registry.buildReport({url:"https://example.com"});
 assert.equal(r.recommendation,"CHECKS_INCOMPLETE");
 assert.ok(r.checks.every(c=>c.checkedAt&&c.engineName&&c.status));
});

test("validated local AI image evidence appears in its own report section",()=>{
 const checkedAt=new Date().toISOString();
 const r=registry.buildReport({engineResults:{ai_image_detection:{
  engineName:"RAIW source-pipeline classifier",engineVersion:"0.13.2",status:"RISK_INDICATORS",
  summary:"AI-generation pipeline indicators detected; this is probabilistic evidence.",
  checkedAt,inputScope:"selected image bytes",coverage:"full image pixel source-pipeline analysis",
  evidence:{syntheticProbability:0.94,modelSha256:"verified"},limitations:["Not proof of authorship.","Does not detect every manipulation."],privacyMode:"local-model"
 }}});
 const c=r.checks.find(x=>x.id==="ai_image_detection");
 assert.equal(c.status,"RISK_INDICATORS");
 assert.equal(c.engineName,"RAIW source-pipeline classifier");
 assert.equal(r.recommendation,"CAUTION");
});
test("video, audio, manipulation, and malware remain separate and not tested without engines",()=>{
 const r=registry.buildReport();
 for(const id of ["image_manipulation","ai_video_detection","ai_audio_detection","malware_scan"])
  assert.equal(r.checks.find(x=>x.id===id).status,"NOT_TESTED");
});
test("malformed engine evidence fails closed",()=>{
 const r=registry.buildReport({engineResults:{ai_image_detection:{status:"NO_OBVIOUS_FLAGS",summary:"looks good"}}});
 const c=r.checks.find(x=>x.id==="ai_image_detection");
 assert.equal(c.status,"ERROR");
 assert.match(c.summary,/invalid evidence/i);
 assert.equal(r.recommendation,"CHECKS_INCOMPLETE");
});
test("a no-obvious-flags media result is not a global safety verdict while other checks are missing",()=>{
 const checkedAt=new Date().toISOString();
 const r=registry.buildReport({engineResults:{ai_image_detection:{
  engineName:"test image engine",engineVersion:"test-1",status:"NO_OBVIOUS_FLAGS",
  summary:"No AI-generation signal was detected by this model.",checkedAt,
  inputScope:"selected image bytes",coverage:"full image",evidence:{score:0.02},
  limitations:["A negative result does not prove authenticity."],privacyMode:"local-model"
 }}});
 assert.equal(r.checks.find(x=>x.id==="ai_image_detection").status,"NO_OBVIOUS_FLAGS");
 assert.equal(r.recommendation,"CHECKS_INCOMPLETE");
});

test("QR URL with unknown reputation is inconclusive, never a clean result",()=>{
 const c=registry.qrShield("https://example.com/");
 assert.equal(c.status,"INCONCLUSIVE");
 assert.match(c.limitations.join(" "),/No DNS/);
});
test("URL analyzer exceptions are recorded as errors with a stable reason",()=>{
 const original=registry.safeLink;
 // Oversized/invalid user input is rejected by the analyzer and must not be
 // converted into a positive or silently skipped result.
 const c=registry.safeLink("x".repeat(2049));
 assert.equal(c.status,"NOT_CHECKED");
 assert.equal(c.failureReason,"URL_INPUT_REJECTED");
});
test("engine failure reason is preserved while optional non-sensitive fields are normalized",()=>{
 const checkedAt=new Date().toISOString();
 const c=registry.normalizeEngineResult("malware_scan","file_security",{
  engineName:"Test scanner",engineVersion:"1.0",status:"ERROR",summary:"Scanner failed.",
  checkedAt,inputScope:"selected file",coverage:"none",evidence:{},limitations:["No scan completed."],
  privacyMode:"local",failureReason:"SIGNATURE_DATABASE_UNAVAILABLE"
 },null);
 assert.equal(c.failureReason,"SIGNATURE_DATABASE_UNAVAILABLE");
});


test("local file evidence SHA-256 matches a known byte fixture",async()=>{
 const evidence=require("../public/file-evidence.js");
 const {webcrypto}=require("node:crypto");
 const bytes=Buffer.from("VIRIFIXO");
 const file={size:bytes.length,arrayBuffer:async()=>bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength)};
 const result=await evidence.sha256(file,webcrypto,true);
 assert.equal(result.status,"CALCULATED");
 assert.equal(result.algorithm,"SHA-256");
 assert.equal(result.value,"cef2e3f2c9c7c61ac877bc002d0820904198c7d9245fb7af855dd6ae80083833");
});
test("local file evidence refuses oversized files before reading them",async()=>{
 const evidence=require("../public/file-evidence.js");
 let read=false;
 const file={size:evidence.MAX_BYTES+1,arrayBuffer:async()=>{read=true;throw new Error("must not read");}};
 const result=await evidence.sha256(file,require("node:crypto").webcrypto,true);
 assert.equal(result.status,"NOT_CALCULATED");
 assert.equal(read,false);
});
test("local file evidence fails closed when Web Crypto is unavailable",async()=>{
 const evidence=require("../public/file-evidence.js");
 const file={size:1,arrayBuffer:async()=>new Uint8Array([1]).buffer};
 const result=await evidence.sha256(file,null,true);
 assert.equal(result.status,"NOT_AVAILABLE");
});


test("website inline JavaScript parses and image/video reports fail closed when engines are absent",()=>{
 const fs=require("node:fs");
 const html=fs.readFileSync(require("node:path").join(__dirname,"../public/index.html"),"utf8");
 const scripts=html.split("<script>").slice(1).map(part=>part.split("</script>")[0]).filter(x=>x.trim());
 assert.equal(scripts.length,1,"expected one inline application script");
 assert.doesNotThrow(()=>new Function(scripts[0]),"website application JavaScript must parse");
 for(const phrase of ["Malware / antivirus","AI generation","Image manipulation","Source / provenance / C2PA","Video deepfake / AI generation","Audio deepfake / AI generation","NOT TESTED","SHA-256 evidence fingerprint"])
  assert.ok(html.includes(phrase),"missing report field: "+phrase);
 assert.ok(html.includes('id="imageResult"'));
 assert.ok(html.includes('id="videoResult"'));
 assert.ok(html.includes('body.print-video-report'));
});


test("website audio review is a separate local-only report with explicit untested checks",()=>{
 const fs=require("node:fs"),path=require("node:path");
 const html=fs.readFileSync(path.join(__dirname,"../public/index.html"),"utf8");
 for(const id of ["audioFile","audioPreview","analyzeAudio","audioResult","audioReportFields","audioReportTime","printAudioReport","saveAudioPdf"])
  assert.ok(html.includes('id="'+id+'"'),"missing audio report element: "+id);
 for(const phrase of ["AI-generated speech / voice cloning","Audio editing / splicing","Malware / antivirus","Speaker identity / authenticity","Source / provenance / C2PA","NOT TESTED","NOT ESTABLISHED"])
  assert.ok(html.includes(phrase),"missing explicit audio report boundary: "+phrase);
 assert.match(html,/body\.print-audio-report/);
 const privacy=fs.readFileSync(path.join(__dirname,"../public/privacy-policy.html"),"utf8");
 assert.match(privacy,/image, video or audio file is previewed/);
 assert.match(privacy,/do not upload the selected media file to VIRIFIXO servers/);
 assert.match(privacy,/استنساخ الصوت/);
});
test("website audio selection and report handler never upload audio or invoke C2PA",()=>{
 const fs=require("node:fs"),path=require("node:path");
 const html=fs.readFileSync(path.join(__dirname,"../public/index.html"),"utf8");
 const start=html.indexOf('$("audioFile").addEventListener("change"');
 const end=html.indexOf('$("saveAudioPdf").addEventListener',start);
 assert.ok(start>=0&&end>start,"expected the isolated audio workflow");
 const audioFlow=html.slice(start,end);
 assert.doesNotMatch(audioFlow,/fetch\(|FormData|XMLHttpRequest|sendBeacon|VIRIFIXOC2PA/);
 assert.match(audioFlow,/sha256ForReport\(file\)/);
 assert.match(audioFlow,/window\.print\(\)/);
 assert.match(html,/selectedAudioFile=null/);
 assert.match(html,/if \(currentAudioURL\) URL\.revokeObjectURL\(currentAudioURL\)/);
});


test("starting an audio, image/video or YouTube check clears stale reports from other sections",()=>{
 const fs=require("node:fs"),path=require("node:path");
 const html=fs.readFileSync(path.join(__dirname,"../public/index.html"),"utf8");
 assert.match(html,/function clearYoutubeReportForNewCheck\(\)/);
 assert.match(html,/function clearAudioReportForNewCheck\(\)/);
 assert.match(html,/function clearLocalMediaReportForNewCheck\(\)/);
 assert.match(html,/audioFile"\)\.addEventListener\("change",[\s\S]*?clearYoutubeReportForNewCheck\(\);[\s\S]*?clearLocalMediaReportForNewCheck\(\)/);
 assert.match(html,/\$\("file"\)\.addEventListener\("change",[\s\S]*?clearYoutubeReportForNewCheck\(\);[\s\S]*?clearAudioReportForNewCheck\(\)/);
 assert.match(html,/\$\("verify"\)\.addEventListener\("click",[\s\S]*?clearLocalMediaReportForNewCheck\(\);[\s\S]*?clearAudioReportForNewCheck\(\)/);
});
