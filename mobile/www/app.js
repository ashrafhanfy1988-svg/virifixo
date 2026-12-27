
"use strict";
const screens=[...document.querySelectorAll(".screen")];
let lang="en",objectUrl=null,lastYoutubeResult=null;
const tr=(en,ar)=>lang==="ar"?ar:en;
const reportData=window.VIRIFIXOReportData={youtube:null,youtubeError:null,media:null,safeLink:null,qr:null,qrImage:null,engineRegistry:null,meta:null};
const MAX_SHA256_BYTES=64*1024*1024;
function beginReport(kind){
 if(kind){
  for(const key of Object.keys(reportData)){if(key!=="meta")reportData[key]=null;}
  persistYoutubeReport();
 }
 const now=new Date(),stamp=now.toISOString().replace(/[-:TZ.]/g,"").slice(0,14);
 const suffix=Math.random().toString(36).slice(2,8).toUpperCase();
 reportData.meta={id:"VF-"+stamp+"-"+suffix,createdAt:now.toISOString()};
 return reportData.meta;
}
async function sha256File(file){
 if(!window.crypto||!window.crypto.subtle)return {ok:false,reason:"Web Crypto is unavailable on this device."};
 if(!Number.isFinite(file.size)||file.size>MAX_SHA256_BYTES)return {ok:false,reason:"File exceeds the 64 MB on-device hashing limit; no hash was calculated."};
 const bytes=await file.arrayBuffer();
 const digest=await window.crypto.subtle.digest("SHA-256",bytes);
 const hash=Array.from(new Uint8Array(digest),value=>value.toString(16).padStart(2,"0")).join("");
 return {ok:true,hash};
}
window.VIRIFIXOHashFile=sha256File;
// Persist only public YouTube metadata on this device so the video report survives app restarts.
// Clearing or changing the checked URL removes the prior snapshot to prevent stale reports.
// Local media metadata, pasted URLs, and QR contents remain session-only.
const REPORT_STORAGE_KEY="virifixo.public-youtube-report.v1";
try{
 const saved=JSON.parse(localStorage.getItem(REPORT_STORAGE_KEY)||"null");
 if(saved&&saved.youtube&&["video","channel"].includes(saved.youtube.type)){reportData.youtube=saved.youtube;reportData.meta=saved.meta||null;}
}catch{}
function persistYoutubeReport(){
 try{
  if(reportData.youtube&&["video","channel"].includes(reportData.youtube.type))localStorage.setItem(REPORT_STORAGE_KEY,JSON.stringify({youtube:reportData.youtube,meta:reportData.meta}));
  else localStorage.removeItem(REPORT_STORAGE_KEY);
 }catch{}
}
function renderReport(){
 const summary=document.getElementById("reportSummary"),details=document.getElementById("reportDetails");
 details.replaceChildren();summary.replaceChildren();
 const hasChecks=!!(reportData.youtube||reportData.youtubeError||reportData.media||reportData.safeLink||reportData.qr||reportData.qrImage);
 const verdictLines=[reportData.safeLink,reportData.qr].filter(Array.isArray).flat().filter(line=>String(line).toLowerCase().startsWith("verdict:"));
 const hasRisk=verdictLines.some(line=>{const value=String(line).slice(String(line).indexOf(":")+1).trim().toUpperCase();return value==="REVIEW"||value==="HIGH_RISK"||value==="BLOCK"||value==="CAUTION"||value==="SENSITIVE";});
 const onlyError=!!reportData.youtubeError&&!reportData.youtube&&!reportData.media&&!reportData.safeLink&&!reportData.qr&&!reportData.qrImage;
 const outcome=document.createElement("strong"),next=document.createElement("p");
 const videoOnly=!!reportData.youtube&&reportData.youtube.type==="video";
 let verdictTone="unknown";
 let verdictText=!hasChecks?tr("NO CHECK HAS BEEN RUN YET","لم يتم إجراء أي فحص بعد")
  :onlyError?tr("WE COULDN'T COMPLETE THE CHECK","تعذر إكمال الفحص")
  :hasRisk?tr("A WARNING INDICATOR WAS FOUND","تم العثور على مؤشر تحذيري")
  :videoOnly?tr("WE COULDN'T CONFIRM THIS VIDEO'S SAFETY","لم نتمكن من تأكيد سلامة الفيديو")
  :reportData.safeLink||reportData.qr?tr("NO OBVIOUS LINK FLAGS FOUND","لم تظهر مؤشرات واضحة في نص الرابط")
  :tr("LIMITED REVIEW COMPLETED","اكتملت مراجعة محدودة");
 verdictTone=onlyError||!hasChecks?"unknown":hasRisk?"warning":"unknown";
 const nextText=!hasChecks?tr("Share a video, paste a link, or choose a file.","شارك فيديو أو ألصق رابطاً أو اختر ملفاً.")
  :onlyError?tr("Please try again. This error is not a safety result.","حاول مرة أخرى. الخطأ لا يعني أن المحتوى آمن.")
  :hasRisk?tr("Pause before opening it. See the warning details below.","توقف قبل فتحه. راجع سبب التحذير أدناه.")
  :videoOnly?tr("We checked public YouTube details, not the video itself.","فحصنا بيانات YouTube العامة فقط، ولم نفحص الفيديو نفسه.")
  :reportData.safeLink||reportData.qr?tr("Only the link or QR text was checked — not the destination page or file.","تم فحص نص الرابط أو QR فقط، وليس صفحة الوجهة أو الملف.")
  :tr("Only the checks listed below were performed. No malware or authenticity scan was run.","نُفذت الفحوص الموضحة أدناه فقط. لم يُنفذ فحص فيروسات أو أصالة.");
 outcome.textContent=verdictText;
 next.textContent=nextText;
 summary.replaceChildren(outcome,next);
 summary.className="status report-verdict report-verdict-"+verdictTone;
 const safetyCards=document.getElementById("safetyStatusCards");
 if(safetyCards){
  safetyCards.replaceChildren();
  const parsedVerdicts=verdictLines.map(line=>String(line).slice(String(line).indexOf(":")+1).trim().toUpperCase());
  const dangerVerdict=parsedVerdicts.some(value=>value==="HIGH_RISK"||value==="BLOCK");
  const warningVerdict=parsedVerdicts.some(value=>["REVIEW","CAUTION","SENSITIVE","INVALID","REJECTED"].includes(value));
  const limitedClear=parsedVerdicts.includes("NO_OBVIOUS_FLAGS")||parsedVerdicts.includes("SAFE");
  const safetyTone=dangerVerdict?"danger":warningVerdict?"warning":"unknown";
  const safetyState=dangerVerdict?tr("HIGH RISK","خطر مرتفع")
   :warningVerdict?tr("CHECK THIS LINK","راجع هذا الرابط")
   :limitedClear?tr("NO URL FLAGS FOUND","لا مؤشرات ظاهرة")
   :tr("NOT CONFIRMED","غير مؤكدة");
  const safetyDetail=dangerVerdict?tr("A high-risk URL/QR indicator was found.","ظهر مؤشر خطر مرتفع في الرابط أو QR.")
   :warningVerdict?tr("A URL/QR warning needs your attention.","يوجد تحذير في الرابط أو QR.")
   :limitedClear?tr("Limited text check only; no malware scan.","فحص نصي محدود فقط؛ دون فحص فيروسات.")
   :reportData.youtube?tr("The video and file were not scanned for malware.","لم يُفحص الفيديو أو الملف ضد البرمجيات الضارة.")
   :reportData.media?tr("File preview and metadata only; no malware scan.","معاينة الملف وبياناته فقط؛ دون فحص فيروسات.")
   :tr("No safety scan has been completed.","لم يكتمل فحص للسلامة.");
  const authenticityDetail=reportData.youtube?tr("The video itself was not analyzed for AI or editing.","لم يُحلل الفيديو نفسه لكشف الذكاء الاصطناعي أو التعديل.")
   :reportData.media?tr("Preview and frame samples do not prove authenticity.","المعاينة وعينات الإطارات لا تثبت الأصالة.")
   :tr("No authenticity analysis has been performed.","لم يُنفذ تحليل للأصالة.");
  const sourceState=reportData.youtube?tr("YOUTUBE DATA FOUND","بيانات YouTube متاحة")
   :reportData.media?tr("LOCAL FILE REVIEWED","تمت مراجعة ملف محلي")
   :reportData.safeLink?tr("LINK TEXT REVIEWED","تمت مراجعة نص الرابط")
   :reportData.qr||reportData.qrImage?tr("QR CONTENT REVIEWED","تمت مراجعة محتوى QR")
   :tr("NOT CHECKED","لم يتم الفحص");
  const sourceDetail=reportData.youtube?tr("Public platform metadata; account ownership is not verified.","بيانات عامة من المنصة؛ لم يتم التحقق من ملكية الحساب.")
   :reportData.media?tr("Only the selected file was inspected on this device.","تم فحص الملف المحدد على هذا الجهاز فقط.")
   :reportData.safeLink?tr("URL text only; the destination was not opened.","نص الرابط فقط؛ لم تُفتح الوجهة.")
   :reportData.qr||reportData.qrImage?tr("QR text was reviewed locally; destination not opened.","تمت مراجعة نص QR محلياً؛ لم تُفتح الوجهة.")
   :tr("No source information has been retrieved.","لم يتم استرجاع معلومات عن المصدر.");
  const items=[
   {key:"safe",label:tr("SAFETY","السلامة"),tone:safetyTone,state:safetyState,detail:safetyDetail},
   {key:"authenticity",label:tr("AUTHENTICITY","الأصالة"),tone:"unknown",state:tr("NOT VERIFIED","غير متحقق منها"),detail:authenticityDetail},
   {key:"source",label:tr("SOURCE","المصدر"),tone:"unknown",state:sourceState,detail:sourceDetail}
  ];
  for(const item of items){
   const card=document.createElement("article"),label=document.createElement("strong"),state=document.createElement("span"),detail=document.createElement("small");
   card.className="safety-status-card safety-status-"+item.tone;card.dataset.category=item.key;
   label.textContent=item.label;state.className="safety-status-value";state.textContent=item.state;detail.textContent=item.detail;
   card.setAttribute("aria-label",item.label+": "+item.state+". "+item.detail);
   card.append(label,state,detail);safetyCards.appendChild(card);
  }
 }
 function add(title,lead,lines){
  const card=document.createElement("details"),head=document.createElement("summary"),body=document.createElement("p");
  card.className="card";head.textContent=title+" — "+lead;body.textContent=(lines||[]).join("\n");body.style.whiteSpace="pre-line";
  card.append(head,body);details.appendChild(card);
 }
 if(reportData.meta)add(tr("Report reference","مرجع التقرير"),tr("Report ID: ","معرّف التقرير: ")+reportData.meta.id,[tr("Generated: ","تاريخ الإنشاء: ")+reportData.meta.createdAt]);
 const y=reportData.youtube;
 if(y){
  const video=y.type==="video",stats=y.statistics||{};
  const lead=video?tr("Public video and publishing-account metadata retrieved; original authorship and authenticity are NOT VERIFIED.","تم استلام بيانات الفيديو وحساب النشر العامة؛ لم يتم التحقق من صانع المحتوى الأصلي أو أصالة الفيديو.")
   :tr("Public channel metadata retrieved; channel ownership and account security are NOT VERIFIED.","تم استلام بيانات القناة العامة؛ لم يتم التحقق من ملكية القناة أو أمان الحساب.");
  const lines=[
   tr("Type: ","النوع: ")+(y.type||"NOT AVAILABLE"),
   tr("Title: ","العنوان: ")+(y.title||tr("Not returned","لم تُرجع البيانات")),
   tr("Publishing channel / account (platform metadata): ","قناة / حساب النشر (وفق بيانات المنصة): ")+(y.channelTitle||tr("Not returned","لم تُرجع البيانات")),
   tr("Channel ID: ","معرّف القناة: ")+(y.channelId||tr("Not returned","لم يُرجع")),
   y.channelId&&/^UC[A-Za-z0-9_-]{22}$/.test(y.channelId)?tr("Public channel URL: ","رابط القناة العام: ")+"https://www.youtube.com/channel/"+encodeURIComponent(y.channelId):tr("Public channel URL: ","رابط القناة العام: ")+tr("Not returned","لم يُرجع"),
   video?tr("Video URL: ","رابط الفيديو: ")+(y.videoUrl||"NOT AVAILABLE"):null,
   video?tr("Original creator: ","صانع المحتوى الأصلي: ")+tr("NOT VERIFIED — publishing account is not proof of original authorship.","غير متحقق منه — حساب النشر لا يثبت هوية صانع المحتوى الأصلي."):null,
   video?tr("YouTube publication date (not original creation date): ","تاريخ النشر على YouTube (وليس تاريخ الإنشاء الأصلي): ")+(stats.publishDate||"NOT RETURNED"):null,
   video?tr("Public official contact: ","وسيلة التواصل الرسمية العلنية: ")+tr("Not retrieved or independently verified by this check.","لم يتم جلبها أو التحقق منها بشكل مستقل في هذا الفحص."):null,
   video?tr("Views: ","المشاهدات: ")+(stats.views??"NOT RETURNED"):null,
   video?tr("Likes: ","الإعجابات: ")+(stats.likes??"NOT RETURNED"):null,
   video?tr("Comments: ","التعليقات: ")+(stats.comments??"NOT RETURNED"):null,
   !video?tr("Subscribers: ","المشتركون: ")+(stats.subscribers??"NOT RETURNED"):null,
   !video?tr("Video count: ","عدد الفيديوهات: ")+(stats.videoCount??"NOT RETURNED"):null,
   !video?tr("Total views: ","إجمالي المشاهدات: ")+(stats.totalViews??"NOT RETURNED"):null,
   !video?tr("Channel created: ","تاريخ إنشاء القناة: ")+(stats.joinedDate||"NOT RETURNED"):null,
   tr("Metadata received: ","وقت استلام البيانات: ")+(y.checkedAt||"NOT RECORDED"),
   tr("Source: ","المصدر: ")+(y.source||"YouTube Data API v3"),
   y.description?tr("Description: ","الوصف: ")+y.description:null,
   tr("Limit: ","الحد: ")+(y.note||tr("Public metadata does not prove authenticity or account security.","البيانات العامة لا تثبت الأصالة أو أمان الحساب."))
  ].filter(Boolean);
  add(video?tr("YouTube video","فيديو YouTube"):tr("YouTube channel","قناة YouTube"),lead,lines);
 }
 if(reportData.youtubeError){
  const e=reportData.youtubeError;
  add(tr("YouTube check","فحص YouTube"),tr("ERROR — request did not complete.","خطأ — لم يكتمل الطلب."),[
   tr("Type: ","النوع: ")+(e.type||"NOT AVAILABLE"),
   tr("Error: ","الخطأ: ")+(e.message||"No response was received."),
   tr("Time: ","الوقت: ")+(e.checkedAt||"NOT RECORDED"),
   tr("No safety or authenticity conclusion is available from a failed request.","لا يمكن استخلاص نتيجة أمان أو أصالة من طلب فاشل.")
  ]);
 }
 if(reportData.media){
  const lines=Array.isArray(reportData.media)?reportData.media:[String(reportData.media)];
  add(tr("Local media review","مراجعة الوسائط المحلية"),lines[0]||tr("Local review completed.","اكتملت المراجعة المحلية."),lines);
 }
 if(reportData.safeLink){
  const lines=Array.isArray(reportData.safeLink)?reportData.safeLink:[String(reportData.safeLink)];
  add("SafeLink",lines[0]||tr("Local URL review completed.","اكتملت مراجعة الرابط محلياً."),lines);
 }
 if(reportData.qr){
  const lines=Array.isArray(reportData.qr)?reportData.qr:[String(reportData.qr)];
  add("QR Shield",lines[0]||tr("QR text review completed.","اكتملت مراجعة نص QR."),lines);
 }
 if(reportData.qrImage){
  const lines=Array.isArray(reportData.qrImage)?reportData.qrImage:[String(reportData.qrImage)];
  add(tr("QR image scan","فحص صورة QR"),lines[0]||tr("Local image decoding completed.","اكتمل فك الصورة محلياً."),lines);
 }
 add(tr("Checks not performed","فحوص لم تُنفذ"),tr("These are pending checks, not clean results.","هذه فحوص معلّقة وليست نتائج سليمة."),[
  tr("Virus / malware scan: NOT PERFORMED.","فحص الفيروسات والبرمجيات الضارة: لم يُنفذ."),
  tr("Hacker / channel-account compromise: NOT CHECKED.","اختراق الحساب أو القناة: لم يُفحص."),
  tr("Video authenticity: NOT ESTABLISHED.","أصالة الفيديو: لم يتم إثباتها."),
  tr("AI-generated video / image: NOT ANALYZED.","الفيديو أو الصورة المُنشأة بالذكاء الاصطناعي: لم يتم تحليلها."),
  tr("Composite images / visual manipulation: NOT ANALYZED.","الصور المركبة أو التلاعب البصري: لم يتم تحليلها."),
  tr("Fraud / impersonation / deception: NOT DETERMINED.","الاحتيال أو انتحال الهوية أو الخداع: لم يتم تحديده."),
  tr("False or fabricated event: NOT VERIFIED.","الحدث الزائف أو المختلق: لم يتم التحقق منه."),
  tr("Third-party social video content: NOT FETCHED / NOT ANALYZED.","محتوى فيديوهات المنصات الاجتماعية: لم يتم جلبه أو تحليله."),
  tr("Misleading content / scam: NOT DETERMINED.","المحتوى المضلل أو الاحتيال: لم يتم تحديده."),
  tr("Fake / not-real media: NOT ESTABLISHED.","الوسائط المزيفة أو غير الحقيقية: لم يتم إثباتها."),
  tr("Independent fact-checking: NOT PERFORMED.","التدقيق المستقل للوقائع: لم يُنفذ.")
 ]);
 add(tr("Evidence limitations","حدود الأدلة"),tr("Evidence, not assumptions.","أدلة، لا افتراضات."),[
  tr("YouTube metadata describes public platform fields; it does not prove video authenticity, publisher identity, or account security.","بيانات YouTube تصف الحقول العامة للمنصة؛ ولا تثبت أصالة الفيديو أو هوية الناشر أو أمان الحساب."),
  tr("SafeLink and QR Shield provide local indicators only; they do not contact destinations or provide antivirus protection.","يقدم SafeLink وQR Shield مؤشرات محلية فقط؛ ولا يتصلان بوجهات الروابط ولا يوفران حماية مضاد فيروسات."),
  tr("Shared Reels and social-media links are reviewed as URL text only; the hosted video content is not fetched or analyzed.","روابط Reels والروابط الاجتماعية تُراجع كنص رابط فقط؛ لا يتم جلب محتوى الفيديو المستضاف أو تحليله."),
  tr("SHA-256 identifies the exact inspected file bytes; it does not prove authorship or authenticity.","تحدد بصمة SHA-256 بايتات الملف الذي تم فحصه؛ ولا تثبت المؤلف أو الأصالة."),
  tr("VIRIFIXO is independent and is not affiliated with or endorsed by Google or YouTube.","VIRIFIXO مشروع مستقل وغير تابع لـ Google أو YouTube ولا يحظى بتأييدهما.")
 ]);
 persistYoutubeReport();
}
function go(id){screens.forEach(s=>s.hidden=s.id!==id);document.querySelectorAll("nav [data-go]").forEach(b=>b.setAttribute("aria-current",b.dataset.go===id?"page":"false"));if(id==="report")renderReport();window.scrollTo(0,0)}
document.getElementById("refreshReport").addEventListener("click",renderReport);
document.getElementById("newCheckButton").addEventListener("click",()=>{
 cancelYoutubeRequest();
 reportData.youtube=null;reportData.youtubeError=null;reportData.media=null;reportData.safeLink=null;reportData.qr=null;reportData.qrImage=null;reportData.meta=null;
 lastYoutubeResult=null;lastPreplayReport=null;validatedYoutubeVideoId=null;verifiedYoutubeVideoId=null;lastVerifiedType=null;
 try{localStorage.removeItem(REPORT_STORAGE_KEY);}catch{}
 const youtubeUrl=document.getElementById("youtubeUrl");youtubeUrl.value="";youtubeUrl.dispatchEvent(new Event("input",{bubbles:true}));
 document.getElementById("checkReportText").value="";
 const preplay=document.getElementById("preplaySafetyReport");if(preplay){preplay.replaceChildren();preplay.hidden=true;}
 document.getElementById("createCheckReport").hidden=true;document.getElementById("checkReportActions").hidden=true;
 const mediaPicker=document.getElementById("mediaFile");mediaPicker.value="";selectedMediaFile=null;document.getElementById("analyzeMedia").disabled=true;
 document.getElementById("mediaInfo").textContent=tr("Choose a new image or video to begin.","اختر صورة أو فيديو جديداً للبدء.");
 document.getElementById("mediaPreview").replaceChildren();document.getElementById("exifInfo").replaceChildren();document.getElementById("exifInfo").hidden=true;
 document.getElementById("videoFrames").hidden=true;document.getElementById("frameGrid").replaceChildren();
 if(objectUrl){URL.revokeObjectURL(objectUrl);objectUrl=null;}
 for(const id of ["safeLinkUrl","qrPayload","qrImage"]){const field=document.getElementById(id);if(field){field.value="";field.dispatchEvent(new Event("input",{bubbles:true}));}}
 renderReport();go("home");
});
document.getElementById("settingsShortcut").addEventListener("click",()=>go("settings"));
document.getElementById("clearReportSnapshot").addEventListener("click",()=>{
 reportData.youtube=null;reportData.youtubeError=null;reportData.meta=null;persistYoutubeReport();reportData.media=null;reportData.safeLink=null;reportData.qr=null;reportData.qrImage=null;reportData.engineRegistry=null;
 lastYoutubeResult=null;try{localStorage.removeItem(REPORT_STORAGE_KEY);}catch{}renderReport();
 document.getElementById("settingsStatus").textContent=tr("Current report snapshot cleared. Run checks again to create a new report.","تم مسح نسخة التقرير الحالية. أعد الفحوص لإنشاء تقرير جديد.");
});
document.querySelectorAll("[data-go]").forEach(b=>b.addEventListener("click",()=>go(b.dataset.go)));
document.getElementById("language").addEventListener("click",()=>{lang=lang==="en"?"ar":"en";document.documentElement.lang=lang;document.documentElement.dir=lang==="ar"?"rtl":"ltr";document.getElementById("language").textContent=lang==="ar"?"English":"العربية";document.querySelectorAll("[data-en][data-ar]").forEach(el=>{if(el.tagName!=="INPUT"&&el.tagName!=="TEXTAREA")el.textContent=el.dataset[lang];});if(lastYoutubeResult)renderYoutubeResult(lastYoutubeResult);if(lastPreplayReport)renderPreplaySafetyReport(lastPreplayReport.raw,lastPreplayReport.metadata);if(!document.getElementById("report").hidden)renderReport();});
const VIRIFIXO_API_BASE="https://virifixo-1.onrender.com";
let validatedYoutubeVideoId=null,verifiedYoutubeVideoId=null,lastVerifiedType=null,activeYoutubeRequest=null,youtubeRequestId=0,lastPreplayReport=null;
function getYoutubeVideoId(raw){
 const u=new URL(raw),host=u.hostname.toLowerCase().replace(/^www\./,"");
 if(u.protocol!=="https:"||u.username||u.password||u.port||!["youtube.com","m.youtube.com","youtu.be"].includes(host))throw new Error("Please enter a valid HTTPS YouTube URL.");
 const idPattern="[A-Za-z0-9_-]{11}";
 let match=null,id=null;
 if(host==="youtu.be"){
  match=u.pathname.match(new RegExp("^/("+idPattern+")$"));
  if(!match)throw new Error("Please enter one exact YouTube video URL.");
  id=match[1];
 }else if(u.pathname==="/watch"){
  id=u.searchParams.get("v");
 }else{
  match=u.pathname.match(new RegExp("^/(?:shorts|embed|live)/("+idPattern+")$"));
  if(match)id=match[1];
 }
 if(!id||!new RegExp("^"+idPattern+"$").test(id))throw new Error("The video ID or URL path is not valid.");
 return id;
}
function validateChannelUrl(raw){
 const u=new URL(raw),host=u.hostname.toLowerCase().replace(/^www\./,"");
 if(u.protocol!=="https:"||u.username||u.password||u.port||!["youtube.com","m.youtube.com"].includes(host))throw new Error("Please enter a valid HTTPS YouTube channel URL.");
 return /^\/(?:channel\/UC[A-Za-z0-9_-]{22}|@([A-Za-z0-9._-]{3,})|user\/[A-Za-z0-9._-]+)\/?$/.test(u.pathname);
}
function renderYoutubeResult(data){
 lastYoutubeResult=data;reportData.youtubeError=null;if(!reportData.meta)beginReport();
 const checkedAt=new Date().toISOString();
 reportData.meta.createdAt=checkedAt;
 reportData.youtube={type:data.type,title:data.title||data.channelTitle,channelTitle:data.channelTitle,channelId:data.channelId,videoId:data.videoId,videoUrl:data.videoId?"https://www.youtube.com/watch?v="+encodeURIComponent(data.videoId):"",description:data.description||"",checkedAt,statistics:data.statistics||{},source:data.source,note:data.note};
 persistYoutubeReport();
 const box=document.getElementById("youtubeResults");box.replaceChildren();
 const add=(label,value)=>{if(value===undefined||value===null||value==="")return;const row=document.createElement("p");const strong=document.createElement("strong");strong.textContent=label+": ";row.append(strong,document.createTextNode(String(value)));box.appendChild(row);};
 add(tr("Type","النوع"),data.type==="video"?tr("Video","فيديو"):data.type==="channel"?tr("Channel","قناة"):data.type);add(tr("Title","العنوان"),data.title||data.channelTitle);add(tr("Channel","القناة"),data.channelTitle);add(tr("Channel ID","معرّف القناة"),data.channelId);
 if(typeof data.channelId==="string"&&/^UC[A-Za-z0-9_-]{22}$/.test(data.channelId)){const row=document.createElement("p"),link=document.createElement("a");link.href="https://www.youtube.com/channel/"+encodeURIComponent(data.channelId);link.target="_blank";link.rel="noopener noreferrer";link.textContent=tr("Open public YouTube channel","فتح قناة YouTube العامة");row.appendChild(link);box.appendChild(row);}
 add(tr("Video ID","معرّف الفيديو"),data.videoId);
 if(typeof data.description==="string"&&data.description.trim()){const details=document.createElement("details"),summary=document.createElement("summary"),description=document.createElement("p");summary.textContent=tr("Show video description","عرض وصف الفيديو");description.textContent=data.description;details.append(summary,description);box.appendChild(details);}
 const s=data.statistics||{};
 if(data.type==="video"){add(tr("Views","المشاهدات"),s.views);add(tr("Likes","الإعجابات"),s.likes);add(tr("Comments","التعليقات"),s.comments);add(tr("Duration (seconds)","المدة (بالثواني)"),s.durationSeconds);add(tr("Published","تاريخ النشر"),s.publishDate);}
 else{add(tr("Subscribers","المشتركون"),s.subscribers);add(tr("Videos","الفيديوهات"),s.videoCount);add(tr("Total views","إجمالي المشاهدات"),s.totalViews);add(tr("Created","تاريخ الإنشاء"),s.joinedDate);}
 add(tr("Source","المصدر"),data.source);add(tr("Important note","ملاحظة مهمة"),data.note);
 if(data.thumbnailUrl){const img=document.createElement("img");img.className="preview";img.alt="YouTube thumbnail";img.src=data.thumbnailUrl;box.appendChild(img);}
}
// No provider is trusted by default. A provider may be added only after its terms,
// provenance, false-positive handling, privacy, and server-side verification are reviewed.
const TRUSTED_THREAT_PROVIDER_IDS=new Set([]);
function isFreshThreatTimestamp(value){
 if(typeof value!=="string"||!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?(?:Z|[+-]\d{2}:\d{2})$/.test(value))return false;
 const time=Date.parse(value);if(!Number.isFinite(time))return false;
 const age=Date.now()-time;return age>=-5*60*1000&&age<=24*60*60*1000;
}
function renderVerifiedThreatWarning(finding){
 const box=document.getElementById("verifiedThreatWarning");
 box.replaceChildren();box.hidden=true;
 if(!finding||finding.confirmed!==true||typeof finding.providerId!=="string"||!TRUSTED_THREAT_PROVIDER_IDS.has(finding.providerId)||typeof finding.provider!=="string"||!finding.provider.trim()||finding.provider.length>100||typeof finding.evidence!=="string"||!finding.evidence.trim()||finding.evidence.length>1200||!isFreshThreatTimestamp(finding.checkedAt))return false;
 const labels={phishing:tr("Confirmed phishing indicator","تم تأكيد مؤشر تصيّد احتيالي"),malware:tr("Malware threat indicator","تم تأكيد مؤشر برمجية ضارة"),impersonation:tr("Confirmed impersonation indicator","تم تأكيد مؤشر انتحال هوية"),fraud:tr("Confirmed fraud indicator","تم تأكيد مؤشر احتيال")};
 const label=labels[finding.category];if(!label)return false;
 const heading=document.createElement("h2");heading.textContent=tr("SECURITY WARNING — REVIEW BEFORE OPENING","تحذير أمني — راجع قبل الفتح");box.appendChild(heading);
 const tag=document.createElement("div");tag.className="threat-label";tag.textContent=label;box.appendChild(tag);
 const evidence=document.createElement("p");evidence.textContent=tr("Evidence: ","الدليل: ")+finding.evidence;box.appendChild(evidence);
 const source=document.createElement("p");source.textContent=tr("Threat intelligence source: ","مصدر معلومات التهديد: ")+finding.provider;box.appendChild(source);
 const time=document.createElement("p");time.textContent=tr("Checked at: ","وقت الفحص: ")+finding.checkedAt;box.appendChild(time);
 const note=document.createElement("p");note.textContent=tr("This warning applies to the specific indicator and evidence shown. It does not prove that a YouTube-hosted video file contains a virus or that the channel owner is a criminal.","ينطبق التحذير على المؤشر والدليل المحددين فقط. ولا يثبت أن ملف فيديو مستضافاً على YouTube يحتوي على فيروس أو أن صاحب القناة مجرم.");box.appendChild(note);
 box.hidden=false;return true;
}
function appendInvestigatorHeader(box,state){
 const header=document.createElement("div");header.className="investigator-header"+(state==="warning"?" warning":"");
 const avatar=document.createElement("div");avatar.className="investigator-avatar";avatar.setAttribute("aria-hidden","true");
 avatar.innerHTML='<svg viewBox="0 0 64 64" role="presentation" xmlns="http://www.w3.org/2000/svg"><path d="M15 25 19 12Q32 4 45 12L49 25V43Q43 55 32 57 21 55 15 43Z" fill="#163b60" stroke="#8bdcff" stroke-width="2"/><path d="M20 26Q32 19 44 26L42 39Q32 45 22 39Z" fill="#071626" stroke="#4ab9ff" stroke-width="2"/><path d="M24 32H40" stroke="#8ce7ff" stroke-width="4" stroke-linecap="round"/><path d="M25 47 32 51 39 47" fill="none" stroke="#58c8ff" stroke-width="2" stroke-linecap="round"/><path d="M12 30H7M57 30H52" stroke="#8bdcff" stroke-width="3" stroke-linecap="round"/></svg>';
 const copy=document.createElement("div");copy.className="investigator-copy";
 const name=document.createElement("strong");name.textContent="VIRIFIXO Digital Investigator";
 const subtitle=document.createElement("span");subtitle.textContent=state==="warning"?tr("Evidence-backed warning state","حالة تحذير مدعومة بالدليل"):tr("Reviewing evidence — not making assumptions","يراجع الأدلة ولا يصدر أحكاماً افتراضية");
 copy.append(name,subtitle);header.append(avatar,copy);box.appendChild(header);
}
function renderPreplaySafetyReport(raw,metadata){
 lastPreplayReport={raw,metadata,checkedAt:new Date().toISOString()};
 renderVerifiedThreatWarning(metadata.verifiedThreatFinding);
 const box=document.getElementById("preplaySafetyReport");box.replaceChildren();box.hidden=false;
 appendInvestigatorHeader(box,document.getElementById("verifiedThreatWarning").hidden?"info":"warning");
 const heading=document.createElement("h2");heading.textContent=tr("Optional pre-playback review — partial","مراجعة اختيارية قبل التشغيل — جزئية");box.appendChild(heading);
 const intro=document.createElement("p");intro.textContent=tr("This optional review is not a virus-free certificate. You may play a valid YouTube video without completing it. The submitted YouTube URL was sent to the VIRIFIXO server for public metadata lookup; the URL-text heuristic below runs locally on this device.","هذه المراجعة اختيارية وليست شهادة بخلو الفيديو من الفيروسات. يمكنك تشغيل فيديو YouTube صحيح دون إكمالها. تم إرسال رابط YouTube إلى خادم VIRIFIXO لجلب البيانات العامة؛ أما التحليل الاستدلالي لنص الرابط فيعمل محلياً على الجهاز.");box.appendChild(intro);
 const add=(label,value)=>{const row=document.createElement("p"),strong=document.createElement("strong");strong.textContent=label+": ";row.append(strong,document.createTextNode(value));box.appendChild(row);};
 let urlCheck=tr("Not checked — local analyzer unavailable","لم يُفحص — أداة التحليل المحلي غير متاحة"),urlFlags=[];
 const analyzer=window.VIRIFIXOSafeLinkAnalyzer;
 if(analyzer){try{const result=analyzer.analyze(raw);urlFlags=result.flags||[];urlCheck=result.verdict==="NO_OBVIOUS_FLAGS"?tr("Completed: no obvious URL-text indicators found (not proof of safety)","اكتمل: لم تظهر مؤشرات واضحة في نص الرابط (وهذا لا يثبت الأمان)"):tr("Completed: URL-text indicators require review","اكتمل: توجد مؤشرات في نص الرابط تستدعي المراجعة");if(urlFlags.length)urlCheck+=" — "+urlFlags.map(f=>f.code).join(", ");}catch{urlCheck=tr("Could not analyze this URL locally","تعذر تحليل الرابط محلياً");}}
 add(tr("YouTube public metadata","بيانات YouTube العامة"),tr("Completed","مكتمل"));
 add(tr("Metadata source","مصدر البيانات"),metadata.source||"YouTube Data API v3");
 add(tr("Checked at","وقت الفحص"),new Date().toLocaleString());
 add(tr("Local URL structure review","مراجعة بنية الرابط محلياً"),urlCheck);
 for(const flag of urlFlags)add(tr("URL indicator · "+flag.code,"مؤشر الرابط · "+flag.code),flag.detail);
 lastPreplayReport.urlCheck=urlCheck;
 add(tr("URL review limitation","حدود مراجعة الرابط"),tr("URL text only; no DNS, reputation, destination-page, redirect-following, or antivirus check.","نص الرابط فقط؛ لا يوجد فحص DNS أو السمعة أو صفحة الوجهة أو تتبع التحويلات أو مضاد فيروسات."));
 add(tr("Malware / virus scan","فحص الفيروسات والبرمجيات الضارة"),tr("NOT CHECKED — no antivirus scan is connected","لم يُفحص — لا توجد أداة مضاد فيروسات متصلة"));
 add(tr("Channel or account compromise","اختراق القناة أو الحساب"),tr("NOT VERIFIED — public metadata cannot establish account security","لم يتم التحقق — البيانات العامة لا تثبت سلامة الحساب"));
 add(tr("AI-generated or manipulated media","المحتوى المولّد أو المعدّل بالذكاء الاصطناعي"),tr("NOT CHECKED — no AI-origin detector is connected","لم يُفحص — لا توجد أداة كشف منشأ الذكاء الاصطناعي متصلة"));
 const decision=document.createElement("p");decision.textContent=tr("Result: PARTIAL REVIEW. You may choose to open the video after reading these limitations; VIRIFIXO has not certified it as safe or authentic.","النتيجة: مراجعة جزئية. يمكنك اختيار تشغيل الفيديو بعد قراءة هذه الحدود؛ لم يصدر VIRIFIXO شهادة بأنه آمن أو أصلي.");box.appendChild(decision);
 document.getElementById("createCheckReport").hidden=!["video","channel"].includes(metadata.type);
}
function refreshYoutubePlayerAvailability(){
 const type=document.getElementById("youtubeType").value,raw=document.getElementById("youtubeUrl").value.trim(),player=document.getElementById("loadYoutubePlayer");
 validatedYoutubeVideoId=null;player.disabled=true;
 if(type!=="video"||!raw)return;
 try{validatedYoutubeVideoId=getYoutubeVideoId(raw);player.disabled=!validatedYoutubeVideoId;}
 catch{}
}
document.getElementById("youtubeUrl").addEventListener("input",()=>{lastYoutubeResult=null;reportData.youtube=null;reportData.youtubeError=null;persistYoutubeReport();cancelYoutubeRequest();refreshYoutubePlayerAvailability();resetYoutubePlayer();});
function cancelYoutubeRequest(){youtubeRequestId++;if(activeYoutubeRequest){activeYoutubeRequest.abort();activeYoutubeRequest=null;}const button=document.getElementById("verifyYoutube");button.disabled=false;button.textContent=tr("Check with VIRIFIXO","الفحص عبر VIRIFIXO");document.getElementById("youtubeStatus").textContent=tr("Input changed. Previous verification was cancelled; check again to use the new URL.","تم تغيير الرابط وإلغاء الفحص السابق. اضغط الفحص مرة أخرى للتحقق من الرابط الجديد.");}
function resetYoutubePlayer(){
 lastYoutubeResult=null;lastPreplayReport=null;verifiedYoutubeVideoId=null;
 const report=document.getElementById("preplaySafetyReport");report.replaceChildren();report.hidden=true;
 const reportButton=document.getElementById("createCheckReport");reportButton.hidden=true;document.getElementById("checkReportActions").hidden=true;document.getElementById("checkReportText").value="";
 const threatWarning=document.getElementById("verifiedThreatWarning");threatWarning.replaceChildren();threatWarning.hidden=true;
 const shell=document.getElementById("youtubePlayerShell");shell.replaceChildren();
 const placeholder=document.createElement("div");placeholder.className="youtube-player-placeholder";
 placeholder.textContent=lang==="ar"?"يمكن تشغيل الفيديو هنا عبر مشغل YouTube المضمّن.":"Load the embedded YouTube player after confirming the video URL.";
 shell.appendChild(placeholder);
 document.getElementById("youtubeResults").textContent=tr("Verification results will appear here.","ستظهر نتائج الفحص هنا.");
 lastVerifiedType=null;
}
document.getElementById("youtubeType").addEventListener("change",()=>{
 cancelYoutubeRequest();resetYoutubePlayer();reportData.youtube=null;reportData.youtubeError=null;persistYoutubeReport();
 const type=document.getElementById("youtubeType").value,url=document.getElementById("youtubeUrl");
 url.placeholder=type==="video"?"https://www.youtube.com/watch?v=VIDEO_ID":"https://www.youtube.com/@channel";
 document.getElementById("youtubeResults").textContent="Verification results will appear here.";
 refreshYoutubePlayerAvailability();
});
document.getElementById("verifyYoutube").addEventListener("click",async()=>{
 const raw=document.getElementById("youtubeUrl").value.trim(),type=document.getElementById("youtubeType").value;
 beginReport("youtube");reportData.youtubeError=null;
 const status=document.getElementById("youtubeStatus"),button=document.getElementById("verifyYoutube");
 cancelYoutubeRequest();lastYoutubeResult=null;reportData.youtube=null;reportData.youtubeError=null;persistYoutubeReport();lastVerifiedType=null;verifiedYoutubeVideoId=null;lastPreplayReport=null;const reportBox=document.getElementById("preplaySafetyReport");reportBox.replaceChildren();reportBox.hidden=true;document.getElementById("createCheckReport").hidden=true;document.getElementById("checkReportActions").hidden=true;document.getElementById("checkReportText").value="";refreshYoutubePlayerAvailability();
 document.getElementById("youtubeResults").textContent=tr("No verification result yet.","لا توجد نتيجة فحص حتى الآن.");
 document.getElementById("youtubePlayerShell").replaceChildren();
 const placeholder=document.createElement("div");placeholder.className="youtube-player-placeholder";placeholder.textContent=tr("The embedded player is available for video links.","يتوفر مشغل الفيديو عند إدخال رابط فيديو صحيح.");document.getElementById("youtubePlayerShell").appendChild(placeholder);
 try{
  if(type==="video"){validatedYoutubeVideoId=getYoutubeVideoId(raw);if(!validatedYoutubeVideoId)throw new Error(tr("Please enter a single-video URL, not a channel URL.","أدخل رابط فيديو واحداً وليس رابط قناة."));}
  else if(!validateChannelUrl(raw))throw new Error(tr("Supported channel URLs: /@handle, /channel/UC…, or /user/username.","روابط القنوات المدعومة: ‎/@handle أو ‎/channel/UC… أو ‎/user/username."));
 }catch(e){status.textContent=e.message||tr("Please enter a valid YouTube URL.","يرجى إدخال رابط YouTube صحيح.");return;}
 button.disabled=true;button.textContent=lang==="ar"?"جارٍ الفحص…":"Checking…";
 status.textContent=tr("Connecting securely to the VIRIFIXO server. The first request may take longer while the server wakes up.","جارٍ الاتصال الآمن بخادم VIRIFIXO. قد يستغرق الطلب الأول وقتاً أطول أثناء تشغيل الخادم.");
 const requestId=++youtubeRequestId,controller=new AbortController();activeYoutubeRequest=controller;
 const timer=setTimeout(()=>controller.abort(),65000);
 try{
  const response=await fetch(VIRIFIXO_API_BASE+"/api/verify",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({type,url:raw}),signal:controller.signal,mode:"cors",credentials:"omit"});
  const data=await response.json().catch(()=>({ok:false,error:"The server returned an unreadable response."}));
  if(requestId!==youtubeRequestId)return;
  if(!response.ok||!data.ok)throw new Error(data.error||("Verification failed (HTTP "+response.status+")."));
  if(type==="video"&&(data.type!=="video"||data.videoId!==validatedYoutubeVideoId))throw new Error("The returned video ID does not match the submitted URL.");
  lastVerifiedType=type;verifiedYoutubeVideoId=type==="video"?validatedYoutubeVideoId:null;renderYoutubeResult(data);renderPreplaySafetyReport(raw,data);refreshYoutubePlayerAvailability();status.textContent=tr("YouTube metadata retrieved. The report below lists what was and was not checked; it is not a malware or authenticity clearance.","تم جلب بيانات YouTube. يوضح التقرير أدناه ما تم فحصه وما لم يتم؛ ولا يُعد تصريحاً بخلو المحتوى من البرمجيات الضارة أو إثباتاً لأصالته.");renderReport();go("report");
 }catch(e){
  if(requestId===youtubeRequestId){const message=e.name==="AbortError"?tr("The request timed out. The server may be waking up; please try again.","انتهت مهلة الطلب. قد يكون الخادم قيد التشغيل؛ حاول مرة أخرى."): (e.message||tr("Could not connect to the VIRIFIXO server.","تعذر الاتصال بخادم VIRIFIXO."));status.textContent=message;const checkedAt=new Date().toISOString();if(!reportData.meta)beginReport();reportData.meta.createdAt=checkedAt;reportData.youtubeError={type,urlType:type,message,checkedAt};renderReport();go("report");}
 }finally{
  clearTimeout(timer);if(requestId===youtubeRequestId){activeYoutubeRequest=null;button.disabled=false;button.textContent=tr("Check with VIRIFIXO","الفحص عبر VIRIFIXO");}
 }
});
function buildCheckReportText(){
 const hasData=[reportData.youtube,reportData.youtubeError,reportData.media,reportData.safeLink,reportData.qr,reportData.qrImage,reportData.engineRegistry].some(Boolean);
 if(!hasData)return null;
 const meta=reportData.meta||beginReport(),summary=document.getElementById("reportSummary");
 const overall=summary.querySelector("strong")?.textContent.trim()||"NOT AVAILABLE";
 const nextAction=summary.querySelector("p")?.textContent.trim()||"NOT AVAILABLE";
 const lines=[
  "VIRIFIXO — UNIFIED EVIDENCE REPORT",
  "Overall:",
  overall,
  "Next action:",
  nextAction,
  "Report ID:",
  meta.id,
  "Generated:",
  meta.createdAt,
  "",
  "YOUTUBE"
 ];
 if(reportData.youtube){const y=reportData.youtube,s=y.statistics||{};lines.push("Status: PUBLIC METADATA RETRIEVED","Type: "+(y.type||"NOT AVAILABLE"),"Title: "+(y.title||"NOT RETURNED"),"Channel / page name: "+(y.channelTitle||"NOT RETURNED"),"Channel ID: "+(y.channelId||"NOT RETURNED"),"Source: "+(y.source||"YouTube Data API v3"),"Checked at: "+(y.checkedAt||"NOT RECORDED"));if(y.type==="video")lines.push("Video URL: "+(y.videoUrl||"NOT AVAILABLE"),"Published: "+(s.publishDate||"NOT RETURNED"),"Views: "+(s.views??"NOT RETURNED"),"Likes: "+(s.likes??"NOT RETURNED"),"Comments: "+(s.comments??"NOT RETURNED"));else lines.push("Subscribers: "+(s.subscribers??"NOT RETURNED"),"Video count: "+(s.videoCount??"NOT RETURNED"),"Total views: "+(s.totalViews??"NOT RETURNED"),"Channel created: "+(s.joinedDate??"NOT RETURNED"));if(y.description)lines.push("Description: "+y.description);}
 else if(reportData.youtubeError)lines.push("Status: ERROR","Error: "+reportData.youtubeError.message,"Checked at: "+reportData.youtubeError.checkedAt);
 if(reportData.media)lines.push("","LOCAL MEDIA",...(Array.isArray(reportData.media)?reportData.media:[String(reportData.media)]));
 if(reportData.safeLink)lines.push("","SAFELINK",...(Array.isArray(reportData.safeLink)?reportData.safeLink:[String(reportData.safeLink)]));
 if(reportData.qr)lines.push("","QR SHIELD",...(Array.isArray(reportData.qr)?reportData.qr:[String(reportData.qr)]));
 if(reportData.qrImage)lines.push("","QR IMAGE",...(Array.isArray(reportData.qrImage)?reportData.qrImage:[String(reportData.qrImage)]));
 if(reportData.engineRegistry){lines.push("","UNIFIED ENGINE REGISTRY");for(const check of reportData.engineRegistry.checks||[]){lines.push(check.id+": "+check.status+" — "+check.summary);for(const limit of check.limitations||[])lines.push("  Limitation: "+limit);}}
 lines.push("","NOT PERFORMED / NOT TESTED","Virus / malware scan: NOT PERFORMED","Hacker / channel-account compromise: NOT CHECKED","Video authenticity: NOT ESTABLISHED","AI-generated video / image: NOT ANALYZED","Composite images / visual manipulation: NOT ANALYZED","Fraud / impersonation / deception: NOT DETERMINED","False or fabricated event: NOT VERIFIED","Third-party social video content: NOT FETCHED / NOT ANALYZED","Misleading content / scam: NOT DETERMINED","Fake / not-real media: NOT ESTABLISHED","Independent fact-checking: NOT PERFORMED","","Shared Reels/social links are reviewed as URL text only; hosted video content is not fetched or analyzed.","SHA-256 identifies exact file bytes only; it does not prove authorship or authenticity.","VIRIFIXO is independent and is not affiliated with or endorsed by Google or YouTube.");
 return lines.join("\n");
}
document.getElementById("createCheckReport").addEventListener("click",async()=>{
 const report=buildCheckReportText();
 if(!report){document.getElementById("checkReportStatus").textContent=tr("Run a fresh video check before creating a report.","أجرِ فحص فيديو جديداً قبل إنشاء التقرير.");return;}
 document.getElementById("checkReportText").value=report;
 document.getElementById("checkReportActions").hidden=false;
 document.getElementById("checkReportStatus").textContent=tr("Report created locally. Choose Copy or Save, or share it using your device's share menu if available.","تم إنشاء التقرير محلياً. اختر النسخ أو الحفظ، أو شاركه من قائمة المشاركة إذا كانت متاحة.");
 if(typeof navigator.share==="function"){
  try{await navigator.share({title:"VIRIFIXO Media Check Report",text:report});document.getElementById("checkReportStatus").textContent=tr("Share sheet opened. The report was shared only if you selected a destination.","تم فتح قائمة المشاركة. لا تتم المشاركة إلا إذا اخترت جهة الإرسال.");}
  catch(error){if(error.name!=="AbortError")document.getElementById("checkReportStatus").textContent=tr("The share sheet was unavailable. Use Copy or Save below.","تعذرت المشاركة المباشرة. استخدم النسخ أو الحفظ أدناه.");}
 }
});
document.getElementById("copyCheckReport").addEventListener("click",async()=>{
 const text=document.getElementById("checkReportText").value;if(!text)return;
 try{await navigator.clipboard.writeText(text);document.getElementById("checkReportStatus").textContent=tr("Report copied to clipboard.","تم نسخ التقرير.");}
 catch{const area=document.getElementById("checkReportText");area.focus();area.select();document.getElementById("checkReportStatus").textContent=tr("Automatic copy is unavailable. The report is selected; use your device's Copy command.","النسخ التلقائي غير متاح. تم تحديد التقرير؛ استخدم أمر النسخ في جهازك.");}
});
document.getElementById("saveCheckReport").addEventListener("click",()=>{
 const text=document.getElementById("checkReportText").value;if(!text)return;
 const blob=new Blob([text],{type:"text/plain;charset=utf-8"}),url=URL.createObjectURL(blob),a=document.createElement("a");
 a.href=url;a.download="VIRIFIXO-check-report-"+(verifiedYoutubeVideoId||"video")+".txt";a.hidden=true;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);
 document.getElementById("checkReportStatus").textContent=tr("Save requested. Check your device's Downloads or file picker.","تم طلب حفظ التقرير. راجع التنزيلات أو منتقي الملفات في جهازك.");
});
document.getElementById("loadYoutubePlayer").addEventListener("click",()=>{
 const raw=document.getElementById("youtubeUrl").value.trim(),type=document.getElementById("youtubeType").value;
 try{validatedYoutubeVideoId=type==="video"?getYoutubeVideoId(raw):null;}catch{validatedYoutubeVideoId=null;}
 if(!validatedYoutubeVideoId){document.getElementById("youtubeStatus").textContent=tr("Enter a valid single-video YouTube URL to play.","أدخل رابط فيديو YouTube صحيحاً لتشغيله.");refreshYoutubePlayerAvailability();return;}
 const shell=document.getElementById("youtubePlayerShell");shell.replaceChildren();
 const frame=document.createElement("iframe");
 frame.title="YouTube video player";
 frame.src="https://www.youtube-nocookie.com/embed/"+encodeURIComponent(validatedYoutubeVideoId);
 frame.allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share";
 frame.referrerPolicy="strict-origin-when-cross-origin";frame.allowFullscreen=true;
 shell.appendChild(frame);
});
function readJpegExif(buffer){
 const view=new DataView(buffer),has=(o,n)=>Number.isSafeInteger(o)&&Number.isSafeInteger(n)&&o>=0&&n>=0&&o+n<=view.byteLength;
 if(!has(0,4)||view.getUint16(0)!==0xffd8)return ["Not a readable JPEG file."];
 let p=2;
 while(has(p,4)){
  if(view.getUint8(p)!==0xff){p++;continue;}
  const marker=view.getUint8(p+1),len=view.getUint16(p+2);
  if(len<2||!has(p,2+len))return ["JPEG metadata segment is truncated."];
  if(marker===0xe1){
   const start=p+4;
   if(!has(start,14))return ["EXIF metadata segment is incomplete."];
   if(view.getUint32(start)!==0x45786966||view.getUint16(start+4)!==0)return ["No readable EXIF header found."];
   const t=start+6;
   if(!has(t,8))return ["EXIF TIFF header is incomplete."];
   const byteOrder=view.getUint16(t),little=byteOrder===0x4949;
   if(!little&&byteOrder!==0x4d4d)return ["EXIF byte order is invalid."];
   const u16=o=>has(o,2)?view.getUint16(o,little):null;
   const u32=o=>has(o,4)?view.getUint32(o,little):null;
   if(u16(t+2)!==42)return ["EXIF TIFF marker is invalid."];
   const firstOffset=u32(t+4);
   if(firstOffset===null||firstOffset>view.byteLength-t)return ["EXIF directory offset is invalid."];
   const directories=[{offset:t+firstOffset,kind:"IFD0"}],out=[];
   const tags={0x010f:"Camera make",0x0110:"Camera model",0x0131:"Software",0x9003:"Date/time original"};
   for(let d=0;d<directories.length;d++){
    const directory=directories[d],count=u16(directory.offset);
    if(count===null||!has(directory.offset+2,count*12))return ["EXIF directory is truncated."];
    for(let i=0;i<count;i++){
     const e=directory.offset+2+i*12,tag=u16(e),type=u16(e+2),n=u32(e+4);
     if(tag===0x8769&&type===4&&n===1&&directory.kind==="IFD0"){
      const subOffset=u32(e+8);
      if(subOffset!==null&&subOffset<=view.byteLength-t)directories.push({offset:t+subOffset,kind:"EXIF"});
      continue;
     }
     if(tag===0x8825){out.push("GPS metadata: present");continue;}
     if(!tags[tag]||type!==2||n===null||n<1||n>=512)continue;
     const valueOffset=u32(e+8),off=n<=4?e+8:(valueOffset===null||valueOffset>view.byteLength-t?-1:t+valueOffset);
     if(off<0||!has(off,n))continue;
     let value="";for(let j=0;j<n&&view.getUint8(off+j)!==0;j++)value+=String.fromCharCode(view.getUint8(off+j));
     if(value)out.push(tags[tag]+": "+value);
    }
   }
   return out.length?out:["No supported EXIF fields found."];
  }
  if(marker===0xda||marker===0xd9)break;
  p+=2+len;
 }
 return ["No readable JPEG EXIF segment found."];
}
async function waitForVideoEvent(video,successEvent,errorMessage,timeoutMs=10000,trigger=()=>{}){
 await new Promise((resolve,reject)=>{
  let timer;const cleanup=()=>{clearTimeout(timer);video.removeEventListener(successEvent,done);video.removeEventListener("error",fail);};
  const done=()=>{cleanup();resolve();},fail=()=>{cleanup();reject(new Error(errorMessage));};
  video.addEventListener(successEvent,done,{once:true});video.addEventListener("error",fail,{once:true});
  timer=setTimeout(()=>{cleanup();reject(new Error("Video processing timed out. Try a shorter or supported video."));},timeoutMs);
  try{trigger();}catch(error){cleanup();reject(error);}
 });
}
async function sampleVideoFrames(video){
 const wrap=document.getElementById("videoFrames"),grid=document.getElementById("frameGrid");grid.replaceChildren();wrap.hidden=false;
 if(video.readyState<1)await waitForVideoEvent(video,"loadedmetadata","Video metadata could not be read.");
 if(!Number.isFinite(video.duration)||video.duration<=0)throw new Error("Video duration is unavailable.");
 if(!video.videoWidth||!video.videoHeight)throw new Error("Video dimensions are unavailable or unsupported.");
 const times=[1,2,3,4,5].map(n=>video.duration*n/6);
 try{
  for(let i=0;i<times.length;i++){
   await waitForVideoEvent(video,"seeked","Could not seek this video frame.",10000,()=>{video.currentTime=times[i];});
   const canvas=document.createElement("canvas");canvas.width=Math.min(video.videoWidth,480);canvas.height=Math.max(1,Math.round(video.videoHeight*(canvas.width/video.videoWidth)));
   const context=canvas.getContext("2d");if(!context)throw new Error("Video frame canvas is unavailable.");
   context.drawImage(video,0,0,canvas.width,canvas.height);
   const tile=document.createElement("div"),img=document.createElement("img");img.className="preview";img.src=canvas.toDataURL("image/jpeg",0.75);img.alt="Video frame "+(i+1);
   const caption=document.createElement("small");caption.textContent="Frame "+(i+1)+" — "+times[i].toFixed(2)+" s";tile.append(img,caption);grid.appendChild(tile);
  }
 }finally{
  try{video.currentTime=0;}catch{}
 }
}
let selectedMediaFile=null;
const mediaPicker=document.getElementById("mediaFile");
const analyzeButton=document.getElementById("analyzeMedia");
const mediaInfo=document.getElementById("mediaInfo");
mediaPicker.addEventListener("change",()=>{
 selectedMediaFile=mediaPicker.files?.[0]||null;reportData.media=null;renderReport();
 const preview=document.getElementById("mediaPreview"),exif=document.getElementById("exifInfo"),frames=document.getElementById("videoFrames");
 preview.replaceChildren();exif.hidden=true;exif.textContent="";frames.hidden=true;document.getElementById("frameGrid").replaceChildren();
 if(objectUrl){URL.revokeObjectURL(objectUrl);objectUrl=null;}
 analyzeButton.disabled=!selectedMediaFile;
 if(!selectedMediaFile){mediaInfo.textContent="No file selected.";return;}
 mediaInfo.textContent="Selected: "+selectedMediaFile.name+" | Type: "+(selectedMediaFile.type||"unknown")+" | Size: "+(selectedMediaFile.size/1048576).toFixed(2)+" MB. Press Analyze to begin.";
});
analyzeButton.addEventListener("click",async()=>{
 const file=selectedMediaFile;if(!file)return;
 beginReport("media");reportData.media=null;
 analyzeButton.disabled=true;mediaPicker.disabled=true;
 analyzeButton.textContent=lang==="ar"?"جارٍ التحليل…":"Analyzing…";
 const preview=document.getElementById("mediaPreview"),exif=document.getElementById("exifInfo"),frames=document.getElementById("videoFrames");
 preview.replaceChildren();exif.hidden=true;exif.textContent="";frames.hidden=true;document.getElementById("frameGrid").replaceChildren();
 if(objectUrl){URL.revokeObjectURL(objectUrl);objectUrl=null;}objectUrl=URL.createObjectURL(file);
 mediaInfo.textContent=tr("Reviewing the selected file locally…","جارٍ مراجعة الملف المحدد محلياً…");
 let shaLine="SHA-256: NOT AVAILABLE";
 try{
  const hashed=await sha256File(file);
  shaLine=hashed.ok?"SHA-256: "+hashed.hash:"SHA-256: NOT CALCULATED — "+hashed.reason;
  if(file.type.startsWith("image/")){
   const img=document.createElement("img");img.className="preview";img.src=objectUrl;img.alt="Local image preview";
   await new Promise((resolve,reject)=>{img.onload=resolve;img.onerror=()=>reject(new Error("Image preview could not be loaded."));});
   preview.appendChild(img);
   let exifLines=[];
   if(file.type==="image/jpeg"){exif.hidden=false;exifLines=readJpegExif(await file.arrayBuffer());exif.textContent="Local EXIF review: "+exifLines.join(" | ");}
   else{exif.hidden=false;exifLines=["EXIF reader currently supports JPEG files only."];exif.textContent="EXIF reader currently supports JPEG files only.";}
   reportData.media=[
    "Result: Local image review completed.",
    "Checked at: "+new Date().toISOString(),
    shaLine,
    "Hash scope: exact selected file bytes.",
    "EXIF observations: "+exifLines.join(" | "),
    "Malware scan: NOT PERFORMED.",
    "AI-generation / manipulation analysis: NOT TESTED.",
    "Authenticity: NOT ESTABLISHED."
   ];
   mediaInfo.textContent=tr("Image preview and limited local metadata review completed.","اكتملت معاينة الصورة ومراجعة محدودة للبيانات محلياً.");
  }else if(file.type.startsWith("video/")){
   const video=document.createElement("video");video.className="preview";video.controls=true;video.playsInline=true;video.src=objectUrl;preview.appendChild(video);
   await sampleVideoFrames(video);
   reportData.media=[
    "Result: Local video preview completed.",
    "Checked at: "+new Date().toISOString(),
    shaLine,
    "Hash scope: exact selected file bytes.",
    "Video frame samples: five local preview samples; not a forensic authenticity test. Thumbnails are not included in this report.",
    "Malware scan: NOT PERFORMED.",
    "Audio analysis: NOT PERFORMED.",
    "AI-generation / manipulation analysis: NOT TESTED.",
    "Authenticity: NOT ESTABLISHED."
   ];
   mediaInfo.textContent=tr("Video preview and five local frame samples completed. No file was uploaded.","اكتملت معاينة الفيديو واستخراج خمس عينات محلية. لم يتم رفع الملف.");
  }else{
   reportData.media=["Result: Unsupported file type.","SHA-256: NOT CALCULATED — unsupported file type.","Malware scan: NOT PERFORMED.","Authenticity: NOT ESTABLISHED."];
   mediaInfo.textContent=tr("Unsupported preview type.","نوع الملف غير مدعوم.");
  }
 }catch(err){
  reportData.media=["Result: Analysis incomplete — "+(err.message||"Unable to analyze this file."),"Checked at: "+new Date().toISOString(),shaLine,"Hash scope: exact selected file bytes when available.","Malware scan: NOT PERFORMED.","Authenticity: NOT ESTABLISHED."];
  mediaInfo.textContent=tr("Analysis incomplete: ","التحليل غير مكتمل: ")+(err.message||"Unable to analyze this file.");
 }finally{
  mediaPicker.disabled=false;analyzeButton.disabled=!selectedMediaFile;
  analyzeButton.textContent=lang==="ar"?"تحليل الملف المحدد":"Analyze selected media";
 }
 if(reportData.meta)reportData.meta.createdAt=new Date().toISOString();
  const registry=window.VIRIFIXOEngineRegistry;
  if(registry){
   const dimensions=preview.querySelector("img")?{width:preview.querySelector("img").naturalWidth,height:preview.querySelector("img").naturalHeight}:null;
   reportData.engineRegistry=registry.buildReport({document:file.type.startsWith("image/")?{file,dimensions,metadata:null}:null});
  }
  renderReport();go("report");
});

window.addEventListener("virifixo:analysis-complete",event=>{
 beginReport("analysis");
 const source=event.detail&&event.detail.source,registry=window.VIRIFIXOEngineRegistry;
 if(registry){
  const input={};
  if(source==="SafeLink")input.url=document.getElementById("safeLinkUrl").value.trim();
  if(source==="QR Shield")input.qrPayload=document.getElementById("qrPayload").value;
  reportData.engineRegistry=registry.buildReport(input);
 }
 renderReport();go("report");
});
window.virifixoReceiveSharedText=function(sharedText){
 const shared=window.VIRIFIXOSharedLink;
 const url=shared&&typeof shared.extractSharedUrl==="function"?shared.extractSharedUrl(sharedText):null;
 if(!url){document.getElementById("youtubeStatus").textContent=tr("No web link was found in the shared text.","لم يتم العثور على رابط ويب في النص المشارك.");go("youtube");return;}
 const route=shared.classifySharedUrl(url);
 if(route.kind==="youtube"){
  document.getElementById("youtubeType").value=route.youtubeType;
  document.getElementById("youtubeType").dispatchEvent(new Event("change",{bubbles:true}));
  document.getElementById("youtubeUrl").value=url;
  document.getElementById("youtubeUrl").dispatchEvent(new Event("input",{bubbles:true}));
  go("youtube");
  document.getElementById("youtubeStatus").textContent=tr("Link received from Share. Tap Check with VIRIFIXO when ready; no request has been sent yet.","تم استلام الرابط من المشاركة. اضغط الفحص عبر VIRIFIXO عند الاستعداد؛ لم يتم إرسال أي طلب بعد.");
 }else{
  document.getElementById("safeLinkUrl").value=url;
  go("safelink");
  document.getElementById("safeLinkStatus").textContent=tr("Link received from Share. Tap Analyze URL to review its text; the destination will not be opened.","تم استلام الرابط من المشاركة. اضغط تحليل الرابط لمراجعة نصه؛ لن يتم فتح الوجهة.");
 }
};
async function pasteSharedLink(target){
 const status=document.getElementById(target==="youtube"?"youtubeStatus":"safeLinkStatus");
 try{
  if(!navigator.clipboard||typeof navigator.clipboard.readText!=="function")throw new Error("Clipboard access is unavailable.");
  const text=await navigator.clipboard.readText();
  if(!text.trim())throw new Error("Clipboard is empty.");
  window.virifixoReceiveSharedText(text);
 }catch(error){status.textContent=tr("Clipboard paste is unavailable. Use the keyboard Paste command instead.","تعذر اللصق من الحافظة. استخدم أمر لصق من لوحة المفاتيح.");}
}
document.getElementById("pasteYoutubeUrl").addEventListener("click",()=>pasteSharedLink("youtube"));
document.getElementById("pasteSafeLink").addEventListener("click",()=>pasteSharedLink("safelink"));
function getUnifiedReportText(){return buildCheckReportText()||tr("No completed checks are available yet.","لا توجد فحوص مكتملة حتى الآن.");}
document.getElementById("copyUnifiedReport").addEventListener("click",async()=>{
 const text=getUnifiedReportText(),status=document.getElementById("unifiedReportStatus");
 try{await navigator.clipboard.writeText(text);status.textContent=tr("Unified report copied.","تم نسخ التقرير الموحد.");}
 catch{const area=document.getElementById("checkReportText");area.value=text;area.focus();area.select();status.textContent=tr("Automatic copy is unavailable. The report is selected in the YouTube report panel; use Copy.","النسخ التلقائي غير متاح. تم تحديد التقرير في لوحة YouTube؛ استخدم أمر النسخ.");}
});
document.getElementById("shareUnifiedReport").addEventListener("click",async()=>{
 const text=getUnifiedReportText(),status=document.getElementById("unifiedReportStatus");
 if(typeof navigator.share!=="function"){status.textContent=tr("Device sharing is unavailable. Use Copy or Save instead.","المشاركة غير متاحة على الجهاز. استخدم النسخ أو الحفظ.");return;}
 try{await navigator.share({title:"VIRIFIXO Unified Evidence Report",text});status.textContent=tr("Share sheet opened. Nothing was sent unless you selected a destination.","تم فتح قائمة المشاركة. لم يتم إرسال شيء إلا بعد اختيار جهة المشاركة.");}
 catch(error){if(error.name!=="AbortError")status.textContent=tr("Sharing failed. Use Copy or Save instead.","تعذرت المشاركة. استخدم النسخ أو الحفظ.");}
});
document.getElementById("saveUnifiedReport").addEventListener("click",()=>{
 const text=getUnifiedReportText(),meta=reportData.meta||beginReport(),blob=new Blob([text],{type:"text/plain;charset=utf-8"}),url=URL.createObjectURL(blob),a=document.createElement("a");
 a.href=url;a.download="VIRIFIXO-"+meta.id+".txt";a.hidden=true;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);
 document.getElementById("unifiedReportStatus").textContent=tr("Save requested. Check your device's Downloads or file picker.","تم طلب حفظ التقرير. راجع التنزيلات أو منتقي الملفات في جهازك.");
});

window.addEventListener("pagehide",()=>{if(objectUrl)URL.revokeObjectURL(objectUrl);});
