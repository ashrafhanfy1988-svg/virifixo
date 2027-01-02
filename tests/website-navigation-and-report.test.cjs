const test=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const path=require("node:path");
const {spawnSync}=require("node:child_process");
const html=fs.readFileSync(path.join(__dirname,"../public/index.html"),"utf8");

test("all inline website scripts parse as JavaScript",()=>{
 const scripts=html.split("<script>").slice(1).map(part=>part.split("</script>")[0]);
 assert.ok(scripts.length>0);
 scripts.forEach((script,index)=>{
  const result=spawnSync(process.execPath,["--check"],{input:script,encoding:"utf8"});
  assert.equal(result.status,0,"inline script "+index+" failed syntax check: "+result.stderr);
 });
});

test("settings-style navigation exposes independent media, audio, URL and QR tasks",()=>{
 for(const screen of ["start","about","report","youtube","media","audio","safelink","qr"])
  assert.ok(html.includes('data-open-screen="'+screen+'"')||html.includes('name==="'+screen+'"'),"missing "+screen+" navigation");
 for(const id of ["startScreen","reportScreen","workspace","mediaWorkspace","audioWorkspace","safeLinkWorkspace","qrWorkspace"])
  assert.ok(html.includes('id="'+id+'"'),"missing "+id);
});

test("SafeLink and QR use local analyzers and never echo secret QR payloads",()=>{
 assert.ok(html.includes('<script src="safelink-analyzer.js"></script>'));
 assert.ok(html.includes('<script src="qr-shield.js"></script>'));
 assert.ok(html.includes("VIRIFIXOSafeLinkAnalyzer.analyze(input)"));
 assert.ok(html.includes("VIRIFIXOQrShield.analyzePayload(input)"));
 assert.ok(html.includes("Sensitive QR content is intentionally not reproduced"));
 assert.ok(html.includes("const textValue=String(value"));
 assert.ok(html.includes("Hostname | اسم المضيف"));
 assert.ok(html.includes("لم تظهر مؤشرات واضحة في نص الرابط"));

});

test("each report is copied into one unified report and cleared on a new check",()=>{
 for(const id of ["result","imageResult","videoResult","audioResult","safeLinkResult","qrResult"])
  assert.ok(html.includes('updateReportCenter("'+id+'")'),"report not connected: "+id);
 assert.ok(html.includes("clearReportCenter();"));
 assert.ok(html.includes("Print / Save PDF"));
});

test("website HTML has no duplicate element IDs",()=>{
 const ids=[...html.matchAll(/id="([^"]+)"/g)].map(x=>x[1]);
 const duplicates=ids.filter((id,index)=>ids.indexOf(id)!==index);
 assert.deepEqual([...new Set(duplicates)],[]);
});


test("YouTube report refreshes the unified report only after its latest fields are rendered",()=>{
 const start=html.indexOf("function report(title, data, thumbnailUrl)");
 const end=html.indexOf("// Open a clean, standalone view",start);
 const body=html.slice(start,end);
 assert.ok(start>=0&&end>start);
 assert.ok(body.indexOf('$("reportTime").textContent')<body.indexOf('updateReportCenter("result")'));
 assert.ok(body.includes('addReportIdentity($("report")'));
 assert.ok(html.includes('clearReportCenter();'));
});

test("QR image decoding is local and feature-detected",()=>{
 assert.ok(html.includes('new BarcodeDetector({formats:["qr_code"]})'));
 assert.ok(html.includes("createImageBitmap(file)"));
 assert.ok(html.includes("IMAGE QR DECODING NOT SUPPORTED"));
 assert.ok(html.includes('$("qrPayloadInput").value=codes[0].rawValue'));
});


test("video Save as PDF has one print handler and all local media reports carry identity metadata",()=>{
 const occurrences=html.split('$("saveVideoPdf").addEventListener("click",printVideoVerificationReport)').length-1;
 assert.equal(occurrences,1);
 for(const kind of ["LOCAL IMAGE REVIEW","LOCAL VIDEO REVIEW","LOCAL AUDIO REVIEW","SAFELINK URL TEXT REVIEW","QR SHIELD CONTENT REVIEW","YOUTUBE PUBLIC METADATA REVIEW"])
  assert.ok(html.includes(kind),"missing report identity for "+kind);
});


test("QR web URL report uses SafeLink as authoritative verdict and unsupported text is not a threat verdict",()=>{
 assert.ok(html.includes('if(result.verdict==="REVIEW"||'));
 assert.ok(html.includes('finalVerdict=urlResult.verdict'));
 assert.ok(html.includes('finalVerdict="UNSUPPORTED_TEXT"'));
 assert.ok(html.includes("UNSUPPORTED QR TEXT — NO THREAT CONFIRMED"));
});


test("language toggle updates page title and description as well as RTL/LTR",()=>{
 assert.ok(html.includes('document.title=currentLang==="ar"'));
 assert.ok(html.includes('description.content='));
 assert.ok(html.includes('document.documentElement.dir=currentLang==="ar"?"rtl":"ltr"'));
});


test("About page is positioned for strategic partnership and acquisition, not fundraising",()=>{
 assert.ok(html.includes("Strategic Partnership, Licensing or Acquisition"));
 assert.ok(html.includes("Strategic Acquisition"));
 assert.ok(!html.toLowerCase().includes("funding"));
 assert.ok(!html.toLowerCase().includes("investor"));
 assert.ok(!html.toLowerCase().includes("monthly and annual subscriptions"));
 assert.ok(html.includes("VIRIFIXO 6.0 · Current Engineering Preview"));
});


test("Arabic reports translate common media statuses and SafeLink findings",()=>{
 assert.ok(html.includes("غير مكتمل — تمت مراجعة خصائص الملف والبيانات الوصفية المحلية فقط"));
 assert.ok(html.includes("لم يتم الاختبار — لم يعمل أي محرك لمكافحة الفيروسات"));
 assert.ok(html.includes("HTTP_NOT_ENCRYPTED"));
 assert.ok(html.includes("تم التحليل محلياً على هذا الجهاز"));
});


test("starting any new task clears prior reports from every other task",()=>{
 const start=html.indexOf("function showScreen(name)");
 const end=html.indexOf("function clearReportCenter()",start);
 const body=html.slice(start,end);
 assert.ok(body.includes('["youtube","media","audio","safelink","qr"].includes(name)'));
 for(const helper of ["clearYoutubeReportForNewCheck()","clearLocalMediaReportForNewCheck()","clearAudioReportForNewCheck()","resetStandaloneReport("])
  assert.ok(body.includes(helper),"new-check reset missing "+helper);
});


test("every report begins with a plain-language overall verdict before report metadata",()=>{
 const helper=html.slice(html.indexOf("function addReportIdentity"),html.indexOf("async function buildImageVerification"));
 assert.ok(helper.indexOf("Overall result")>=0);
 assert.ok(helper.indexOf("Overall result")<helper.indexOf("Report ID"));
 for(const phrase of ["PUBLIC METADATA ONLY — SAFETY NOT VERIFIED","INCOMPLETE — AI generation, manipulation","INCOMPLETE — video/audio AI detection","INCOMPLETE — AI speech","URL TEXT REVIEW ONLY — NOT PROOF OF SAFETY","QR CONTENT REVIEW — DESTINATION NOT OPENED"])
  assert.ok(html.includes(phrase),"missing first-line verdict "+phrase);
});


test("YouTube report headline states public metadata only and safety not verified",()=>{
 assert.ok(html.includes("PUBLIC METADATA ONLY — SAFETY NOT VERIFIED | بيانات عامة فقط — لم يتم التحقق من الأمان"));
 assert.ok(html.includes("This report covers public YouTube metadata only."));
 assert.ok(html.indexOf('<div id="report"></div>')<html.indexOf('<div id="channelHeader"'));
});
