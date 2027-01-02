import fs from "node:fs";
import https from "node:https";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";

const here=path.dirname(fileURLToPath(import.meta.url));
const www=path.resolve(here,"../www");
const fixtures=process.env.C2PA_FIXTURES_DIR;
if(!fixtures)throw new Error("C2PA_FIXTURES_DIR is required.");
const samples=[
  {name:"adobe-20220124-A.jpg",mimeType:"image/jpeg",expected:"NO_MANIFEST_FOUND",description:"JPEG without Content Credentials"},
  {name:"adobe-20220124-C.jpg",mimeType:"image/jpeg",expected:"MANIFEST_VALID_TRUST_UNCHECKED",description:"JPEG with valid Content Credentials"},
  {name:"adobe-20220124-E-sig-CA.jpg",mimeType:"image/jpeg",expected:"MANIFEST_INVALID",description:"JPEG with invalid signature"},
  {name:"truepic-20230212-zoetrope.mp4",mimeType:"video/mp4",expected:"MANIFEST_VALID_TRUST_UNCHECKED",description:"MP4 video with signed C2PA provenance"}
];
for(const sample of samples)if(!fs.existsSync(path.join(fixtures,sample.name)))throw new Error("Missing official C2PA test sample: "+sample.name);
const mime={".html":"text/html; charset=utf-8",".js":"text/javascript; charset=utf-8",".wasm":"application/wasm",".css":"text/css; charset=utf-8",".json":"application/json"};
const server=https.createServer({key:fs.readFileSync(process.env.C2PA_TLS_KEY),cert:fs.readFileSync(process.env.C2PA_TLS_CERT)},(req,res)=>{
  const pathname=decodeURIComponent(new URL(req.url,"http://127.0.0.1").pathname);
  const target=path.resolve(www,"."+pathname);
  if(!target.startsWith(www+path.sep)&&target!==www){res.writeHead(403).end();return;}
  fs.readFile(target,(error,data)=>{
    if(error){res.writeHead(404).end("Not found");return;}
    res.writeHead(200,{"Content-Type":mime[path.extname(target)]||"application/octet-stream","Cache-Control":"no-store"});res.end(data);
  });
});
await new Promise(resolve=>server.listen(0,"127.0.0.1",resolve));
let browser;
try{
  browser=await chromium.launch({headless:true,args:["--no-sandbox"]});
  const context=await browser.newContext({ignoreHTTPSErrors:true});
  const page=await context.newPage();
  page.on("console",msg=>{if(msg.type()==="error")console.error("Browser console:",msg.text());});
  page.on("pageerror",error=>console.error("Browser page error:",error.message));
  await page.goto(`https://127.0.0.1:${server.address().port}/index.html`,{waitUntil:"networkidle"});
  await page.waitForFunction(()=>Boolean(window.VIRIFIXOC2PA),{timeout:15000});
  let failed=false;
  for(const sample of samples){
    const base64=fs.readFileSync(path.join(fixtures,sample.name)).toString("base64");
    const inspected=await page.evaluate(async({name,base64})=>{
      const binary=atob(base64),data=new Uint8Array(binary.length);
      for(let i=0;i<binary.length;i++)data[i]=binary.charCodeAt(i);
      const sampleMime=name.toLowerCase().endsWith(".mp4")?"video/mp4":"image/jpeg";
      const file=new File([data],name,{type:sampleMime});
      return {result:await window.VIRIFIXOC2PA.analyze(file),selectedFileSizeBytes:file.size};
    },{name:sample.name,base64});
    const result=inspected.result;
    console.log(JSON.stringify({sample:sample.description,file:sample.name,expected:sample.expected,actual:result.status,selectedFileSizeBytes:inspected.selectedFileSizeBytes,evidence:result.evidence,limitations:result.limitations}));
    if(result.status!==sample.expected)failed=true;
    if(result.evidence?.selectedFileSizeBytes!==inspected.selectedFileSizeBytes)throw new Error("Selected-file input size was not recorded accurately for "+sample.name);
  }
  const race=await page.evaluate(async()=>{
    const original=window.VIRIFIXOC2PA;
    let resolveAnalysis,signalStarted;
    const started=new Promise(resolve=>{signalStarted=resolve;});
    window.VIRIFIXOC2PA={...original,analyze:()=>new Promise(resolve=>{resolveAnalysis=resolve;signalStarted();})};
    document.querySelector('[data-go="media"]').click();
    const transfer=new DataTransfer();
    transfer.items.add(new File([new Uint8Array([0,0,0,0])],"race.mp4",{type:"video/mp4"}));
    const picker=document.getElementById("mediaFile");
    picker.files=transfer.files;
    picker.dispatchEvent(new Event("change",{bubbles:true}));
    document.getElementById("analyzeMedia").click();
    await started;
    const oldReportId=window.VIRIFIXOReportData.meta.id;
    window.VIRIFIXOClearReportExcept("youtube");
    window.VIRIFIXOReportData.youtube={type:"channel",title:"New-check isolation fixture"};
    window.VIRIFIXOReportData.meta={id:"VF-NEW-CHECK-FIXTURE",scanStartedAt:new Date().toISOString(),scanCompletedAt:null,reportCreatedAt:null};
    resolveAnalysis({status:"NO_MANIFEST_FOUND",summary:"Delayed stale fixture result.",evidence:{selectedFileSizeBytes:4}});
    await new Promise(resolve=>setTimeout(resolve,100));
    const state={
      oldReportId,
      currentReportId:window.VIRIFIXOReportData.meta&&window.VIRIFIXOReportData.meta.id,
      youtubePreserved:window.VIRIFIXOReportData.youtube?.title==="New-check isolation fixture",
      mediaCleared:window.VIRIFIXOReportData.media===null,
      c2paCleared:window.VIRIFIXOReportData.c2pa===null,
      reportScreenStayedHidden:document.getElementById("report").hidden
    };
    window.VIRIFIXOC2PA=original;
    return state;
  });
  if(race.currentReportId!=="VF-NEW-CHECK-FIXTURE"||!race.youtubePreserved||!race.mediaCleared||!race.c2paCleared||!race.reportScreenStayedHidden){
    throw new Error("A delayed media/C2PA result modified or navigated over a newer report: "+JSON.stringify(race));
  }
  console.log(JSON.stringify({test:"stale media report isolation",result:"PASS",...race}));

  const qrHashRace=await page.evaluate(async()=>{
    const originalHash=window.VIRIFIXOHashFile;
    let resolveHash,signalStarted;
    const started=new Promise(resolve=>{signalStarted=resolve;});
    window.VIRIFIXOHashFile=()=>new Promise(resolve=>{resolveHash=resolve;signalStarted();});
    document.querySelector('[data-go="qr"]').click();
    const transfer=new DataTransfer();
    transfer.items.add(new File([new Uint8Array([1,2,3,4])],"qr-hash-race.png",{type:"image/png"}));
    const picker=document.getElementById("qrImage");
    picker.files=transfer.files;
    picker.dispatchEvent(new Event("change",{bubbles:true}));
    document.getElementById("qrScanImage").click();
    await started;
    const oldReportId=window.VIRIFIXOReportData.meta.id;
    window.VIRIFIXOClearReportExcept("youtube");
    window.VIRIFIXOReportData.youtube={type:"channel",title:"New report after QR hash"};
    window.VIRIFIXOReportData.meta={id:"VF-NEW-AFTER-QR-HASH",scanStartedAt:new Date().toISOString()};
    resolveHash({ok:true,hash:"fixture-hash"});
    await new Promise(resolve=>setTimeout(resolve,100));
    const state={
      oldReportId,
      currentReportId:window.VIRIFIXOReportData.meta?.id,
      youtubePreserved:window.VIRIFIXOReportData.youtube?.title==="New report after QR hash",
      qrImageCleared:window.VIRIFIXOReportData.qrImage===null,
      reportScreenStayedHidden:document.getElementById("report").hidden
    };
    window.VIRIFIXOHashFile=originalHash;
    return state;
  });
  if(qrHashRace.currentReportId!=="VF-NEW-AFTER-QR-HASH"||!qrHashRace.youtubePreserved||!qrHashRace.qrImageCleared||!qrHashRace.reportScreenStayedHidden){
    throw new Error("A delayed QR image hash modified or navigated over a newer report: "+JSON.stringify(qrHashRace));
  }
  console.log(JSON.stringify({test:"stale QR hash report isolation",result:"PASS",...qrHashRace}));

  const qrDecodeRace=await page.evaluate(async()=>{
    const originalHash=window.VIRIFIXOHashFile,originalDecoder=window.VIRIFIXOQrImage;
    let resolveDecode,signalStarted;
    const started=new Promise(resolve=>{signalStarted=resolve;});
    window.VIRIFIXOHashFile=async()=>({ok:true,hash:"fixture-hash"});
    window.VIRIFIXOQrImage={validateQrImageFile:()=>null,decodeQrImageFile:()=>new Promise(resolve=>{resolveDecode=resolve;signalStarted();})};
    const transfer=new DataTransfer();
    transfer.items.add(new File([new Uint8Array([5,6,7,8])],"qr-decode-race.png",{type:"image/png"}));
    const picker=document.getElementById("qrImage");
    picker.files=transfer.files;
    picker.dispatchEvent(new Event("change",{bubbles:true}));
    document.getElementById("qrScanImage").click();
    await started;
    const oldReportId=window.VIRIFIXOReportData.meta.id;
    const replacementTransfer=new DataTransfer();
    replacementTransfer.items.add(new File([new Uint8Array([9,9,9,9])],"replacement.png",{type:"image/png"}));
    picker.files=replacementTransfer.files;
    picker.dispatchEvent(new Event("change",{bubbles:true}));
    window.VIRIFIXOClearReportExcept("youtube");
    window.VIRIFIXOReportData.youtube={type:"channel",title:"New report after QR decode"};
    window.VIRIFIXOReportData.meta={id:"VF-NEW-AFTER-QR-DECODE",scanStartedAt:new Date().toISOString()};
    resolveDecode({ok:true,payloads:["https://example.com"],oversizedCount:0,skippedCount:0,truncated:false});
    await new Promise(resolve=>setTimeout(resolve,100));
    const state={
      oldReportId,
      currentReportId:window.VIRIFIXOReportData.meta?.id,
      youtubePreserved:window.VIRIFIXOReportData.youtube?.title==="New report after QR decode",
      qrImageCleared:window.VIRIFIXOReportData.qrImage===null,
      reportScreenStayedHidden:document.getElementById("report").hidden
    };
    window.VIRIFIXOHashFile=originalHash;
    window.VIRIFIXOQrImage=originalDecoder;
    return state;
  });
  if(qrDecodeRace.currentReportId!=="VF-NEW-AFTER-QR-DECODE"||!qrDecodeRace.youtubePreserved||!qrDecodeRace.qrImageCleared||!qrDecodeRace.reportScreenStayedHidden){
    throw new Error("A delayed QR decode modified or navigated over a newer report: "+JSON.stringify(qrDecodeRace));
  }
  console.log(JSON.stringify({test:"stale QR decode report isolation",result:"PASS",...qrDecodeRace}));

  const youtubeRace=await page.evaluate(async()=>{
    const originalFetch=window.fetch;
    let resolveFetch,signalStarted;
    const started=new Promise(resolve=>{signalStarted=resolve;});
    window.fetch=()=>new Promise(resolve=>{resolveFetch=resolve;signalStarted();});
    document.querySelector('[data-go="youtube"]').click();
    document.getElementById("youtubeType").value="video";
    document.getElementById("youtubeUrl").value="https://www.youtube.com/watch?v=abcdefghijk";
    document.getElementById("verifyYoutube").click();
    await started;
    const oldReportId=window.VIRIFIXOReportData.meta.id;
    window.VIRIFIXOClearReportExcept("qr");
    window.VIRIFIXOReportData.qr=["Type: UNKNOWN_TEXT","Verdict: REVIEW"];
    window.VIRIFIXOReportData.meta={id:"VF-NEW-AFTER-YOUTUBE",scanStartedAt:new Date().toISOString()};
    resolveFetch({ok:true,json:async()=>({ok:true,type:"video",videoId:"abcdefghijk",title:"Stale YouTube result",channelTitle:"Example",source:"YouTube Data API v3",note:"fixture"})});
    await new Promise(resolve=>setTimeout(resolve,150));
    const state={
      oldReportId,
      currentReportId:window.VIRIFIXOReportData.meta?.id,
      qrPreserved:Array.isArray(window.VIRIFIXOReportData.qr)&&window.VIRIFIXOReportData.qr[0]==="Type: UNKNOWN_TEXT",
      youtubeCleared:window.VIRIFIXOReportData.youtube===null,
      youtubeErrorCleared:window.VIRIFIXOReportData.youtubeError===null,
      reportScreenStayedHidden:document.getElementById("report").hidden
    };
    window.fetch=originalFetch;
    return state;
  });
  if(youtubeRace.currentReportId!=="VF-NEW-AFTER-YOUTUBE"||!youtubeRace.qrPreserved||!youtubeRace.youtubeCleared||!youtubeRace.youtubeErrorCleared||!youtubeRace.reportScreenStayedHidden){
    throw new Error("A delayed YouTube response modified or navigated over a newer report: "+JSON.stringify(youtubeRace));
  }
  console.log(JSON.stringify({test:"stale YouTube report isolation",result:"PASS",...youtubeRace}));

  const pdfRace=await page.evaluate(()=>{
    const reportId="VF-NEW-PDF-REPORT";
    window.VIRIFIXOClearReportExcept(null);
    window.VIRIFIXOReportData.meta={id:reportId,scanStartedAt:new Date().toISOString(),scanCompletedAt:null,reportCreatedAt:null,pdfExportStartedAt:new Date().toISOString(),pdfExportCompletedAt:null};
    window.virifixoNativeReportResult("pdf",true,"Delayed old print job completed.","VF-OLD-PDF-REPORT");
    const staleIgnored=window.VIRIFIXOReportData.meta.pdfExportCompletedAt===null;
    window.virifixoNativeReportResult("pdf",true,"Current report print job completed.",reportId);
    const currentAccepted=typeof window.VIRIFIXOReportData.meta.pdfExportCompletedAt==="string";
    return {reportId,staleIgnored,currentAccepted};
  });
  if(!pdfRace.staleIgnored||!pdfRace.currentAccepted){
    throw new Error("A native PDF callback was not correctly bound to its originating report: "+JSON.stringify(pdfRace));
  }
  console.log(JSON.stringify({test:"stale native PDF callback isolation",result:"PASS",...pdfRace}));

  const reportUi=await page.evaluate(()=>{
    const data=window.VIRIFIXOReportData;
    const meta=()=>({id:"VF-REPORT-UI-FIXTURE",scanStartedAt:new Date().toISOString(),scanCompletedAt:new Date().toISOString(),reportCreatedAt:null,pdfExportStartedAt:null,pdfExportCompletedAt:null});
    const open=()=>document.getElementById("homeReportButton").click();
    const card=key=>{
      const element=document.querySelector('#safetyStatusCards [data-category="'+key+'"]');
      return element?{label:element.querySelector("strong")?.textContent||"",status:element.querySelector(".safety-status-value")?.textContent||""}:null;
    };
    const summary=()=>document.getElementById("reportSummary").textContent;
    window.VIRIFIXOClearReportExcept(null);
    data.media={name:"sample.jpg"};data.mediaKind="image";data.meta=meta();open();
    const image={summary:summary(),visual:card("visual"),malware:card("malware"),intrusion:card("intrusion"),ai:card("ai"),link:card("link")};
    window.VIRIFIXOClearReportExcept(null);
    data.safeLink=["Verdict: NO_OBVIOUS_FLAGS","Host: example.com"];data.meta=meta();open();
    const link={summary:summary(),status:card("link"),malware:card("malware"),intrusion:card("intrusion")};
    window.VIRIFIXOClearReportExcept(null);
    data.qrImage={fileName:"sample-qr.png"};data.meta=meta();open();
    const qr={summary:summary(),status:card("link"),malware:card("malware"),intrusion:card("intrusion")};
    document.getElementById("language").click();
    const arabic={summary:summary(),qrLabel:card("link")?.label||"",malware:card("malware")?.status||"",intrusion:card("intrusion")?.status||""};
    document.getElementById("language").click();
    return {image,link,qr,arabic};
  });
  const reportOk=
    reportUi.image.visual?.label==="IMAGE"&&reportUi.image.visual?.status==="CONTENT NOT ANALYZED"&&
    reportUi.image.malware?.status==="NOT SCANNED"&&reportUi.image.intrusion?.status==="NOT CHECKED"&&
    reportUi.image.ai?.status==="NOT VERIFIED"&&reportUi.image.link===null&&
    reportUi.link.status?.label==="LINK / PHISHING"&&reportUi.link.status?.status==="NO OBVIOUS FLAGS — LIMITED CHECK"&&
    reportUi.link.malware?.status==="NOT SCANNED"&&reportUi.link.intrusion?.status==="NOT CHECKED"&&
    reportUi.qr.summary.includes("QR DECODED — DESTINATION NOT CHECKED")&&
    reportUi.qr.status?.label==="QR CODE / LINK / PHISHING"&&
    reportUi.qr.status?.status==="QR DECODED — LINK NOT CHECKED"&&
    reportUi.qr.malware?.status==="NOT SCANNED"&&reportUi.qr.intrusion?.status==="NOT CHECKED"&&
    reportUi.arabic.summary.includes("تم فك رمز QR — الوجهة لم تُفحص")&&
    reportUi.arabic.qrLabel==="رمز QR / الرابط / التصيد"&&
    reportUi.arabic.malware==="لم يتم الفحص"&&reportUi.arabic.intrusion==="لم يتم الفحص";
  if(!reportOk)throw new Error("First-screen report cards did not show the expected image, link, QR, malware and intrusion statuses in English/Arabic: "+JSON.stringify(reportUi));
  console.log(JSON.stringify({test:"first-screen report statuses for image, SafeLink and QR in English and Arabic",result:"PASS",reportUi}));

  if(failed)throw new Error("One or more real C2PA sample results did not match the expected outcome.");
  console.log("PASS: all four official C2PA samples, including MP4 video, returned their expected outcomes using the packaged browser SDK.");
}finally{
  if(browser)await browser.close();
  await new Promise(resolve=>server.close(resolve));
}
