"use strict";
(() => {
 const $ = id => document.getElementById(id);
 const API_BASE = "https://virifixo-1.onrender.com";
 const safeStatus = $("safeLinkStatus"), safeResult = $("safeLinkResult");
 function setText(el, text){ el.textContent=text; }
 function addLine(parent, label, value){
  const p=document.createElement("p"); const b=document.createElement("strong");
  b.textContent=label+": "; p.append(b,document.createTextNode(String(value))); parent.appendChild(p);
 }
 $("safeLinkAnalyze").addEventListener("click", async () => {
  safeResult.replaceChildren(); safeResult.hidden=true;
  const raw=$("safeLinkUrl").value.trim();
  if(!raw){setText(safeStatus,"Enter a URL. | أدخل رابطاً.");return;}
  if(!$("safeLinkConsent").checked){setText(safeStatus,"Consent is required. No request was sent. | يلزم التأكيد. لم يتم إرسال أي طلب.");return;}
  const privacy=window.VIRIFIXOSafeLinkPrivacy;
  if(!privacy){setText(safeStatus,"Privacy helper unavailable. No request was sent. | حماية الخصوصية غير متاحة. لم يتم الإرسال.");return;}
  const sanitized=privacy.redactSensitiveUrl(raw);
  if(!sanitized.ok){setText(safeStatus,"URL rejected: credentials or invalid URL. No request was sent. | تم رفض الرابط لاحتوائه بيانات دخول أو لصيغته غير الصحيحة. لم يتم الإرسال.");return;}
  let url;
  try{url=new URL(sanitized.url);if(!["https:","http:"].includes(url.protocol))throw new Error();}
  catch{setText(safeStatus,"Only HTTP/HTTPS URLs are supported. No request was sent. | يسمح فقط بروابط HTTP وHTTPS. لم يتم الإرسال.");return;}
  const button=$("safeLinkAnalyze");button.disabled=true;
  setText(safeStatus,sanitized.redacted?"Sensitive values redacted. Sending only after your consent… | تم إخفاء القيم الحساسة. جارٍ الإرسال بعد موافقتك…":"Sending URL for limited analysis… | جارٍ إرسال الرابط للتحليل المحدود…");
  try{
   const response=await fetch(API_BASE+"/api/safelink/analyze",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({url:sanitized.url}),credentials:"omit",redirect:"error",signal:AbortSignal.timeout(15000)});
   const data=await response.json().catch(()=>({ok:false,error:"Unreadable API response"}));
   if(!response.ok||!data.ok)throw new Error(data.error||("HTTP "+response.status));
   const h=document.createElement("h2");h.textContent="Preliminary result | النتيجة الأولية";safeResult.appendChild(h);
   addLine(safeResult,"Verdict | التقييم",data.verdict||"REVIEW");
   addLine(safeResult,"Indicator score (not probability) | درجة المؤشرات وليست احتمالاً",String(data.score??"—")+"/100");
   addLine(safeResult,"Host | النطاق",data.hostname||"—");
   if(data.message)addLine(safeResult,"Summary | الملخص",data.message);
   for(const flag of Array.isArray(data.flags)?data.flags:[])addLine(safeResult,(flag.severity||"review")+" · "+(flag.code||"indicator"),flag.detail||"");
   for(const limitation of Array.isArray(data.limitations)?data.limitations:[])addLine(safeResult,"Limitation | حد الفحص",limitation);
   safeResult.hidden=false;setText(safeStatus,"Analysis complete. Not an antivirus verdict or safety guarantee. | اكتمل التحليل؛ ليست النتيجة حكماً مضاداً للفيروسات أو ضماناً للسلامة.");
  }catch(e){setText(safeStatus,"Analysis unavailable: "+(e.message||"network error")+" | تعذر التحليل حالياً.");}
  finally{button.disabled=false;}
 });
 const qrStatus=$("qrStatus"), qrResult=$("qrResult");
 function renderQr(data){
  qrResult.replaceChildren();qrResult.hidden=false;
  addLine(qrResult,"Type | النوع",data.type||"UNKNOWN");
  addLine(qrResult,"Verdict | التقييم",data.verdict||"REVIEW");
  if(data.host)addLine(qrResult,"Host | النطاق",data.host);
  for(const indicator of Array.isArray(data.indicators)?data.indicators:[])addLine(qrResult,"Indicator | مؤشر",indicator);
  if(data.sensitive)addLine(qrResult,"Privacy | الخصوصية","Sensitive content detected; values are not displayed. | تم رصد بيانات حساسة دون عرض قيمها.");
 }
 $("qrAnalyze").addEventListener("click",()=>{
  qrResult.replaceChildren();qrResult.hidden=true;
  const payload=$("qrPayload").value;
  const analyzer=window.VIRIFIXOQrShield;
  if(!analyzer){setText(qrStatus,"QR analyzer unavailable. | أداة تحليل QR غير متاحة.");return;}
  const result=analyzer.analyzePayload(payload);
  if(result.sensitive) $("qrPayload").value="";
  renderQr(result);
  setText(qrStatus,result.sensitive
   ?"Sensitive QR content detected and cleared from the input. Review stayed local; nothing was sent. | تم اكتشاف محتوى حساس ومسحه من الحقل؛ الفحص محلي ولم يتم إرسال شيء."
   :"Reviewed locally. No data was sent and no link was opened. | تمت المراجعة محلياً دون إرسال بيانات أو فتح روابط.");
 });
 $("qrScanImage").addEventListener("click",async()=>{
  qrResult.replaceChildren();qrResult.hidden=true;
  const file=$("qrImage").files&&$("qrImage").files[0];
  const decoder=window.VIRIFIXOQrImage;
  if(!file){setText(qrStatus,"Choose an image first. | اختر صورة أولاً.");return;}
  if(!decoder){setText(qrStatus,"Local image decoder unavailable. | قارئ الصور المحلي غير متاح.");return;}
  const issue=decoder.validateQrImageFile(file);
  if(issue){setText(qrStatus,"Image rejected: "+issue+" | تم رفض الصورة.");return;}
  const button=$("qrScanImage");button.disabled=true;
  try{
   const decoded=await decoder.decodeQrImageFile(file);
   if(!decoded.ok){
    setText(qrStatus,decoded.error==="UNSUPPORTED_BROWSER"?"This Android WebView does not support local Barcode Detection. Paste decoded QR text instead. No upload was attempted. | هذا WebView لا يدعم قراءة QR محلياً؛ ألصق النص المفكوك بدلاً من ذلك. لم تتم محاولة رفع الصورة.":"Local decoding failed: "+decoded.error+" | تعذرت القراءة المحلية.");
    return;
   }
   if(!decoded.payloads.length){setText(qrStatus,"No QR codes found in this image. | لم يتم العثور على رموز QR في الصورة.");return;}
   const select=document.createElement("select");select.style.cssText="width:100%;padding:12px;margin-top:10px;background:var(--panel2);color:var(--text);border:1px solid var(--line);border-radius:10px";
   decoded.payloads.forEach((payload,index)=>{const option=document.createElement("option");option.value=String(index);option.textContent="QR "+(index+1)+" — Select to inspect locally | اختر للفحص المحلي";select.appendChild(option);});
   const review=document.createElement("button");review.type="button";review.className="primary";review.textContent="Review selected code locally | فحص الرمز المحدد محلياً";
   review.addEventListener("click",()=>{
    const payload=decoded.payloads[Number(select.value)];
    const analyzer=window.VIRIFIXOQrShield;
    if(!analyzer){setText(qrStatus,"QR analyzer unavailable. | أداة تحليل QR غير متاحة.");return;}
    const result=analyzer.analyzePayload(payload);
    renderQr(result);
    setText(qrStatus,result.sensitive
     ?"Sensitive QR content detected. It stayed local and was not displayed or transmitted. | تم اكتشاف محتوى حساس؛ بقي محلياً ولم يُعرض أو يُرسل."
     :"Reviewed locally. No data was sent and no link was opened. | تمت المراجعة محلياً دون إرسال بيانات أو فتح روابط.");
   });
   qrResult.append(select,review);qrResult.hidden=false;
   setText(qrStatus,"Decoded locally: "+decoded.payloads.length+" code(s). Nothing was uploaded. | تمت القراءة محلياً؛ لم يتم رفع أي بيانات.");
  }catch(e){setText(qrStatus,"Local image decoding failed. | فشلت قراءة الصورة محلياً.");}
  finally{button.disabled=false;}
 });
})();
