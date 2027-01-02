"use strict";
(() => {
 const $ = id => document.getElementById(id);
 const safeStatus = $("safeLinkStatus"), safeResult = $("safeLinkResult");
 function setText(el,text){el.textContent=text;}
 function addLine(parent,label,value){
  const p=document.createElement("p"),b=document.createElement("strong");
  b.textContent=label+": ";p.append(b,document.createTextNode(String(value)));parent.appendChild(p);
 }
 function notifyReport(source){window.dispatchEvent(new CustomEvent("virifixo:analysis-complete",{detail:{source}}));}
 $("safeLinkUrl").addEventListener("input",()=>{if(window.VIRIFIXOReportData)window.VIRIFIXOReportData.safeLink=null;safeResult.replaceChildren();safeResult.hidden=true;});
 $("qrPayload").addEventListener("input",()=>{if(window.VIRIFIXOReportData)window.VIRIFIXOReportData.qr=null;qrResult.replaceChildren();qrResult.hidden=true;});
 $("qrImage").addEventListener("change",()=>{qrImageRunId++;if(window.VIRIFIXOClearReportExcept)window.VIRIFIXOClearReportExcept(null);if(window.VIRIFIXOReportData)window.VIRIFIXOReportData.qrImage=null;const scanButton=$("qrScanImage");if(scanButton)scanButton.disabled=false;qrResult.replaceChildren();qrResult.hidden=true;});

 $("safeLinkAnalyze").addEventListener("click",()=>{
  safeResult.replaceChildren();safeResult.hidden=true;if(window.VIRIFIXOReportData)window.VIRIFIXOReportData.safeLink=null;
  const raw=$("safeLinkUrl").value.trim(),analyzer=window.VIRIFIXOSafeLinkAnalyzer;
  if(!raw){setText(safeStatus,"Enter a URL. | أدخل رابطاً.");return;}
  if(!analyzer){setText(safeStatus,"Local analyzer unavailable. | أداة التحليل المحلي غير متاحة.");return;}
  try{
   const data=analyzer.analyze(raw);
   window.VIRIFIXOReportData.safeLink=["Verdict: "+data.verdict,"Checked at: "+new Date().toISOString(),"Indicator score (not probability): "+data.score+"/100","Host: "+data.hostname,"Summary: "+data.message,...data.flags.map(f=>f.code+": "+f.detail),...data.limitations.map(x=>"Limit: "+x)];
   safeResult.className=data.flags.length?"status risk-review":"status";
   const h=document.createElement("h2");h.textContent=data.flags.length?"Review indicators — not a confirmed threat | مؤشرات تستدعي المراجعة وليست تهديداً مؤكداً":"Local result — limited URL-text check | نتيجة محلية — فحص محدود لنص الرابط";safeResult.appendChild(h);
   addLine(safeResult,"Verdict | التقييم",data.verdict);
   addLine(safeResult,"Indicator score (not probability) | درجة المؤشرات وليست احتمالاً",data.score+"/100");
   addLine(safeResult,"Host | النطاق",data.hostname);
   addLine(safeResult,"Summary | الملخص",data.message);
   for(const flag of data.flags)addLine(safeResult,flag.severity+" · "+flag.code,flag.detail);
   for(const limitation of data.limitations)addLine(safeResult,"Limitation | حد الفحص",limitation);
   safeResult.hidden=false;setText(safeStatus,"Completed locally. No URL was sent and no link was opened. | اكتمل الفحص محلياً دون إرسال الرابط أو فتحه.");notifyReport("SafeLink");
  }catch(e){setText(safeStatus,"URL rejected: "+(e.message||"invalid URL")+" | تم رفض الرابط.");if(window.VIRIFIXOReportData)window.VIRIFIXOReportData.safeLink=["URL rejected: "+(e.message||"invalid URL")];notifyReport("SafeLink");}
 });
 const qrStatus=$("qrStatus"), qrResult=$("qrResult");
  let qrImageRunId=0;
 function renderQr(data,linkReview){
  qrResult.replaceChildren();qrResult.hidden=false;
  qrResult.className=(Array.isArray(data.indicators)&&data.indicators.length)||(linkReview&&linkReview.safeLink&&linkReview.safeLink.flags&&linkReview.safeLink.flags.length)?"status risk-review":"status";
  addLine(qrResult,"Interpretation | التفسير","Local QR indicators only; not a confirmed threat or antivirus verdict. | مؤشرات محلية فقط؛ وليست تأكيداً لتهديد أو نتيجة مضاد فيروسات.");
  addLine(qrResult,"Type | النوع",data.type||"UNKNOWN");
  addLine(qrResult,"Verdict | التقييم",data.verdict||"REVIEW");
  if(data.host)addLine(qrResult,"Host | النطاق",data.host);
  if(data.type==="WEB_URL"){
   addLine(qrResult,"Extracted URL domain | اسم نطاق الرابط المستخرج",linkReview&&linkReview.extractedUrlDomain||data.host||"NOT AVAILABLE");
   addLine(qrResult,"SafeLink local verdict | نتيجة SafeLink المحلية",linkReview&&linkReview.safeLink?linkReview.safeLink.verdict:"NOT COMPLETED");
   addLine(qrResult,"Combined QR / SafeLink verdict | النتيجة المجمعة",linkReview&&linkReview.combinedVerdict||"REVIEW");
   addLine(qrResult,"External reputation | سمعة الرابط الخارجية","NOT CONNECTED — no external provider request was made. | غير متصلة — لم يتم إرسال طلب إلى أي مزود خارجي.");
   if(linkReview&&linkReview.safeLink){
    addLine(qrResult,"SafeLink local summary | ملخص SafeLink المحلي",linkReview.safeLink.message);
    for(const flag of linkReview.safeLink.flags)addLine(qrResult,"SafeLink indicator · "+flag.code,flag.detail);
    for(const limitation of linkReview.safeLink.limitations)addLine(qrResult,"SafeLink limitation",limitation);
   }else addLine(qrResult,"SafeLink local status | حالة SafeLink المحلية","NOT COMPLETED — "+(linkReview&&linkReview.safeLinkError||"analyzer unavailable")+" | لم يكتمل التحليل المحلي.");
  }
  for(const indicator of Array.isArray(data.indicators)?data.indicators:[])addLine(qrResult,"Indicator | مؤشر",indicator);
  if(data.sensitive)addLine(qrResult,"Privacy | الخصوصية","Sensitive content detected; values are not displayed. | تم رصد بيانات حساسة دون عرض قيمها.");
 }
 $("qrAnalyze").addEventListener("click",()=>{
  qrResult.replaceChildren();qrResult.hidden=true;if(window.VIRIFIXOReportData){window.VIRIFIXOReportData.qr=null;window.VIRIFIXOReportData.safeLink=null;}
  const payload=$("qrPayload").value;
  const analyzer=window.VIRIFIXOQrShield;
  if(!analyzer){setText(qrStatus,"QR analyzer unavailable. | أداة تحليل QR غير متاحة.");return;}
  const bridge=window.VIRIFIXOQrSafeLinkBridge;
  let review;
  try{review=bridge?bridge.analyze(payload,analyzer,window.VIRIFIXOSafeLinkAnalyzer):{qr:analyzer.analyzePayload(payload),safeLink:null,combinedVerdict:"REVIEW",extractedUrlDomain:null,externalReputation:{status:"NOT_CONNECTED",performed:false}};}
  catch(e){setText(qrStatus,"Local QR / SafeLink review failed: "+(e.message||"analysis unavailable")+" | تعذر إكمال المراجعة المحلية.");return;}
  const result=review.qr;renderQr(result,review);
  if(window.VIRIFIXOReportData){
   const lines=["Type: "+(result.type||"UNKNOWN"),"Verdict: "+(result.verdict||"REVIEW"),"Checked at: "+new Date().toISOString()];
   if(result.type==="WEB_URL"){
    lines.push("Extracted URL domain: "+(review.extractedUrlDomain||result.host||"NOT AVAILABLE"));
    lines.push("SafeLink local verdict: "+(review.safeLink?review.safeLink.verdict:"NOT COMPLETED"));
    if(review.safeLinkError)lines.push("SafeLink local status: ERROR — "+review.safeLinkError);
    lines.push("Combined QR/SafeLink verdict: "+(review.combinedVerdict||"REVIEW"));
    if(review.safeLink){lines.push("SafeLink local indicator score (not probability): "+review.safeLink.score+"/100");for(const flag of review.safeLink.flags)lines.push("SafeLink indicator: "+flag.code+" — "+flag.detail);for(const limitation of review.safeLink.limitations)lines.push("SafeLink limitation: "+limitation);}
    lines.push("External reputation: NOT CONNECTED — no external provider request was made.");
   }
   lines.push(...(result.indicators||[]),"Privacy: decoded content is not uploaded or automatically opened.");
   window.VIRIFIXOReportData.qr=lines;
  }
  const statusMessage=result.type==="WEB_URL"&&!review.safeLink?"QR Shield completed locally, but SafeLink did not complete. The combined result remains at least REVIEW; no URL was sent, no external reputation request was made, and no link was opened. | اكتمل تحليل QR محلياً لكن SafeLink لم يكتمل؛ تظل النتيجة المجمعة REVIEW على الأقل. لم يُرسل الرابط ولم يُفتح.":result.type==="WEB_URL"?"QR Shield and SafeLink URL-text analysis completed locally. No URL was sent, no external reputation request was made, and no link was opened. | اكتمل تحليل QR وSafeLink محلياً دون إرسال الرابط أو فتحه.":"QR Shield completed locally. SafeLink is not applicable to this QR content. No data was uploaded or action launched. | اكتمل تحليل QR محلياً؛ لا ينطبق SafeLink على هذا المحتوى. لم يتم رفع البيانات أو تنفيذ أي إجراء.";setText(qrStatus,statusMessage);notifyReport("QR Shield");
 });
 $("qrScanImage").addEventListener("click",async()=>{
  const runId=++qrImageRunId;
   if(window.VIRIFIXOClearReportExcept)window.VIRIFIXOClearReportExcept("qrImage");
   const report=window.VIRIFIXOBeginReport?window.VIRIFIXOBeginReport():null;
   const qrImageReportId=report&&report.id||window.VIRIFIXOReportData&&window.VIRIFIXOReportData.meta&&window.VIRIFIXOReportData.meta.id;
   qrResult.replaceChildren();qrResult.hidden=true;if(window.VIRIFIXOReportData)window.VIRIFIXOReportData.qrImage=null;
  const file=$("qrImage").files&&$("qrImage").files[0];
  const decoder=window.VIRIFIXOQrImage;
  if(!file){setText(qrStatus,"Choose an image first. | اختر صورة أولاً.");if(window.VIRIFIXOReportData)window.VIRIFIXOReportData.qrImage=["No image selected."];notifyReport("QR image");return;}
  const issue=decoder?decoder.validateQrImageFile(file):null;
  if(issue){setText(qrStatus,"Image rejected: "+issue+" | تم رفض الصورة.");if(window.VIRIFIXOReportData)window.VIRIFIXOReportData.qrImage=["Image rejected: "+issue];notifyReport("QR image");return;}
  let hashLine="SHA-256: NOT AVAILABLE";
  try{if(typeof window.VIRIFIXOHashFile==="function"){const hashed=await window.VIRIFIXOHashFile(file);if(runId!==qrImageRunId||!window.VIRIFIXOReportData?.meta||window.VIRIFIXOReportData.meta.id!==qrImageReportId)return;hashLine=hashed.ok?"SHA-256: "+hashed.hash:"SHA-256: NOT CALCULATED — "+hashed.reason;}}catch(error){if(runId!==qrImageRunId||!window.VIRIFIXOReportData?.meta||window.VIRIFIXOReportData.meta.id!==qrImageReportId)return;hashLine="SHA-256: NOT AVAILABLE";}
  const hashEvidence=["Checked at: "+new Date().toISOString(),hashLine,"Hash scope: exact selected image bytes."];
  if(!decoder){setText(qrStatus,"Local image decoder unavailable. | قارئ الصور المحلي غير متاح.");if(window.VIRIFIXOReportData)window.VIRIFIXOReportData.qrImage=["Local image decoder unavailable.",...hashEvidence];notifyReport("QR image");return;}
  const button=$("qrScanImage");button.disabled=true;
  try{
   const decoded=await decoder.decodeQrImageFile(file);
    if(runId!==qrImageRunId||!window.VIRIFIXOReportData?.meta||window.VIRIFIXOReportData.meta.id!==qrImageReportId)return;
   if(!decoded.ok){
    if(window.VIRIFIXOReportData)window.VIRIFIXOReportData.qrImage=["Image scan unavailable or failed: "+decoded.error,...hashEvidence];notifyReport("QR image");
    setText(qrStatus,decoded.error==="UNSUPPORTED_BROWSER"?"This Android WebView does not support local Barcode Detection. Paste decoded QR text instead. No upload was attempted. | هذا WebView لا يدعم قراءة QR محلياً؛ ألصق النص المفكوك بدلاً من ذلك. لم تتم محاولة رفع الصورة.":"Local decoding failed: "+decoded.error+" | تعذرت القراءة المحلية.");
    return;
   }
   if(!decoded.payloads.length){setText(qrStatus,"No QR codes found in this image. | لم يتم العثور على رموز QR في الصورة.");if(window.VIRIFIXOReportData)window.VIRIFIXOReportData.qrImage=["No QR codes found in the selected image.",...hashEvidence];notifyReport("QR image");return;}
   const select=document.createElement("select");select.style.cssText="width:100%;padding:12px;margin-top:10px;background:var(--panel2);color:var(--text);border:1px solid var(--line);border-radius:10px";
   decoded.payloads.forEach((payload,index)=>{const option=document.createElement("option");option.value=String(index);option.textContent="QR "+(index+1)+" — payload hidden for privacy | تم إخفاء المحتوى للخصوصية";select.appendChild(option);});
   const review=document.createElement("button");review.type="button";review.className="primary";review.textContent="Review selected code locally | فحص الرمز المحدد محلياً";
   review.addEventListener("click",()=>{$("qrPayload").value=decoded.payloads[Number(select.value)];$("qrAnalyze").click();});
   qrResult.append(select,review);
   if(decoded.oversizedCount||decoded.skippedCount||decoded.truncated){
    const note=document.createElement("p");note.textContent="Coverage note: "+(decoded.oversizedCount||0)+" oversized code(s) were excluded; "+(decoded.skippedCount||0)+" additional code(s) were skipped by the review limit. Inspect the original image again in smaller sections if needed. | ملاحظة التغطية: تم استبعاد "+(decoded.oversizedCount||0)+" رمزاً لتجاوز الحجم، وتخطي "+(decoded.skippedCount||0)+" رمز إضافي بسبب حد الفحص. افحص الصورة الأصلية على أجزاء أصغر عند الحاجة.";qrResult.appendChild(note);
   }
   qrResult.hidden=false;
   setText(qrStatus,"Decoded locally: "+decoded.payloads.length+" code(s). Nothing was uploaded. | تمت القراءة محلياً؛ لم يتم رفع أي بيانات.");
   if(window.VIRIFIXOReportData)window.VIRIFIXOReportData.qrImage=["Decoded QR codes: "+decoded.payloads.length,...hashEvidence,"Selected code must be reviewed in QR Shield before a content verdict.","Image bytes and decoded values were not uploaded."];notifyReport("QR image");
  }catch(e){if(runId!==qrImageRunId||!window.VIRIFIXOReportData?.meta||window.VIRIFIXOReportData.meta.id!==qrImageReportId)return;setText(qrStatus,"Local image decoding failed. | فشلت قراءة الصورة محلياً.");if(window.VIRIFIXOReportData)window.VIRIFIXOReportData.qrImage=["Local image decoding failed.",...hashEvidence];notifyReport("QR image");}
  finally{if(runId===qrImageRunId)button.disabled=false;}
 });
})();

