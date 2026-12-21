
"use strict";
const screens=[...document.querySelectorAll(".screen")];
let lang="en",objectUrl=null,lastYoutubeResult=null;
const tr=(en,ar)=>lang==="ar"?ar:en;
const reportData=window.VIRIFIXOReportData={youtube:null,media:null,safeLink:null,qr:null,qrImage:null};
// Persist only public YouTube metadata on this device so the video report survives app restarts.
// Clearing or changing the checked URL removes the prior snapshot to prevent stale reports.
// Local media metadata, pasted URLs, and QR contents remain session-only.
const REPORT_STORAGE_KEY="virifixo.public-youtube-report.v1";
try{
 const saved=JSON.parse(localStorage.getItem(REPORT_STORAGE_KEY)||"null");
 if(saved&&saved.youtube&&saved.youtube.type==="video")reportData.youtube=saved.youtube;
}catch{}
function persistYoutubeReport(){
 try{
  if(reportData.youtube&&reportData.youtube.type==="video")localStorage.setItem(REPORT_STORAGE_KEY,JSON.stringify({youtube:reportData.youtube}));
  else localStorage.removeItem(REPORT_STORAGE_KEY);
 }catch{}
}
function renderReport(){
 const summary=document.getElementById("reportSummary"),details=document.getElementById("reportDetails");details.replaceChildren();
 const entries=[reportData.youtube,reportData.media,reportData.safeLink,reportData.qr,reportData.qrImage].filter(Boolean).length;
 const generatedAt=new Date().toISOString();
 const hasVideo=!!(reportData.youtube&&reportData.youtube.type==="video");
 summary.textContent=hasVideo
  ?tr("YELLOW — PARTIAL REVIEW. Public video metadata retrieved; security and authenticity are not certified. Results saved on this device.","أصفر — مراجعة جزئية. تم استلام بيانات الفيديو العامة؛ لم يتم اعتماد الأمان أو الأصالة. تم حفظ النتائج على هذا الجهاز.")
  :tr("YELLOW — INCOMPLETE REVIEW. Run a YouTube video check to populate the video details. No safety verdict is available.","أصفر — مراجعة غير مكتملة. نفّذ فحص فيديو YouTube لعرض التفاصيل. لا توجد نتيجة اعتماد للسلامة.");
 summary.style.borderColor="#d6a33d";summary.style.background="#392e18";summary.style.color="#ffedc2";
 persistYoutubeReport();
 function add(title,lines){const card=document.createElement("section"),h=document.createElement("h2"),p=document.createElement("p");card.className="card";h.textContent=title;p.textContent=lines.join("\n");p.style.whiteSpace="pre-line";card.append(h,p);details.appendChild(card);}
 const y=reportData.youtube;
 if(y&&y.type==="video"){
  const channelUrl=y.channelId&&/^UC[A-Za-z0-9_-]{22}$/.test(y.channelId)?"https://www.youtube.com/channel/"+y.channelId:"not available";
  const s=y.statistics||{};
  add(tr("Video details","تفاصيل الفيديو"),[
   tr("Video status: public metadata retrieved; authenticity not established","حالة الفيديو: تم استلام البيانات العامة؛ لم يتم إثبات الأصالة"),
   tr("Video title: ","عنوان الفيديو: ")+(y.title||tr("not returned","لم تُرجع البيانات")),
   tr("Channel / page name: ","اسم القناة / الصفحة: ")+(y.channelTitle||tr("not returned","لم تُرجع البيانات")),
   tr("Channel page: ","صفحة القناة: ")+channelUrl,
   tr("Video URL: ","رابط الفيديو: ")+(y.videoUrl||tr("not available","غير متاح")),
   tr("Publication date: ","تاريخ النشر: ")+(s.publishDate||tr("not returned","لم يُرجع")),
   tr("Views: ","المشاهدات: ")+(s.views??tr("not available","غير متاح")),
   tr("Likes: ","الإعجابات: ")+(s.likes??tr("not available","غير متاح")),
   tr("Comments: ","التعليقات: ")+(s.comments??tr("not available","غير متاح")),
   tr("Duration (seconds): ","المدة (بالثواني): ")+(s.durationSeconds??tr("not available","غير متاح")),
   tr("Description: ","الوصف: ")+(y.description||tr("not returned","لم يُرجع")),
   tr("Metadata received: ","وقت استلام البيانات: ")+(y.checkedAt||tr("not recorded","غير مسجل")),
   tr("Metadata source: ","مصدر البيانات: ")+(y.source||"YouTube Data API response")
  ]);
  add(tr("Security assessment","تقييم الأمان"),[
   tr("Virus / malware scan: NOT PERFORMED — no antivirus engine is connected.","فحص الفيروسات والبرمجيات الضارة: لم يُنفذ — لا توجد أداة مضاد فيروسات متصلة."),
   tr("Hacker / channel-account compromise: NOT CHECKED — public video metadata cannot detect account intrusion.","الاختراق / اختراق القناة أو الحساب: لم يتم الفحص — بيانات الفيديو العامة لا تكشف اختراق الحساب."),
   tr("Video authenticity: NOT ESTABLISHED — metadata alone cannot prove the source or integrity of the content.","أصالة الفيديو: لم يتم إثباتها — البيانات الوصفية وحدها لا تثبت المصدر أو سلامة المحتوى."),
   tr("URL text review: see SafeLink results below when a separate URL check was completed.","مراجعة نص الرابط: راجع نتائج SafeLink أدناه إذا تم إجراء فحص مستقل للرابط.")
  ]);
 }else if(y){
  add(tr("YouTube channel details","تفاصيل قناة YouTube"),[
   "Type: "+(y.type||"not available"),"Title: "+(y.title||"not available"),"Channel: "+(y.channelTitle||"not available"),
   "Channel ID: "+(y.channelId||"not available"),"Metadata received: "+(y.checkedAt||"not recorded"),
   "Source: "+(y.source||"YouTube Data API response")
  ]);
 }else{
  add(tr("Video details","تفاصيل الفيديو"),[tr("No video metadata check has been completed in this session.","لم يتم إكمال فحص بيانات أي فيديو في هذه الجلسة.")]);
 }
 add(tr("AI-generated and manipulated content review","فحص المحتوى المُنشأ والمُعدّل بالذكاء الاصطناعي"),[
  tr("AI-generated video / image: NOT ANALYZED — no AI-detection model is connected.","فيديو / صورة مُنشأة بالذكاء الاصطناعي: لم يتم التحليل — لا يوجد نموذج كشف ذكاء اصطناعي متصل."),
  tr("Composite images / visual manipulation: NOT ANALYZED — no forensic image comparison has been run.","الصور المركبة / التلاعب البصري: لم يتم التحليل — لم يُجرَ فحص جنائي لمقارنة الصور."),
  tr("Fraud / impersonation / deception: NOT DETERMINED — check the link and source separately; metadata alone cannot establish fraud.","الاحتيال / انتحال الهوية / الخداع: لم يتم التحديد — افحص الرابط والمصدر بشكل مستقل؛ بيانات الفيديو وحدها لا تثبت الاحتيال."),
  tr("False or fabricated event: NOT VERIFIED — requires independent sources and contextual fact-checking.","حدث زائف أو مختلق: لم يتم التحقق — يتطلب مصادر مستقلة وتدقيقاً للسياق."),
  tr("Important: these are pending checks, not clean results. AI-detection signals can be uncertain and must not be treated as proof on their own.","مهم: هذه فحوص معلّقة وليست نتائج سليمة. مؤشرات كشف الذكاء الاصطناعي قد تكون غير مؤكدة ولا تُعد دليلاً بمفردها.")
 ]);
 add(tr("Overall assessment & recommendations","التقييم النهائي والتوصيات"),[
  tr("Overall result: PARTIAL REVIEW — YELLOW. This is not a clean bill of health or a finding that the video is unsafe.","النتيجة العامة: مراجعة جزئية — أصفر. هذا ليس تصريحاً بخلو المحتوى من المخاطر ولا حكماً بأن الفيديو ضار."),
  tr("Reason: YouTube public metadata was retrieved, but no antivirus scan, account-intrusion check, AI-origin detection, forensic image comparison, or independent fact-check was performed.","السبب: تم استلام بيانات YouTube العامة، لكن لم يُنفذ فحص مضاد فيروسات أو اختراق الحساب أو كشف منشأ الذكاء الاصطناعي أو مقارنة جنائية للصور أو تدقيق مستقل للوقائع."),
  tr("Recommendation: verify the publisher through an independent trusted source; review links before opening; do not download files or provide passwords or verification codes from video links; seek independent corroboration for important claims.","التوصية: تحقق من الناشر عبر مصدر مستقل موثوق؛ راجع الروابط قبل فتحها؛ لا تنزّل ملفات ولا تقدم كلمات مرور أو رموز تحقق عبر روابط الفيديو؛ وابحث عن مصادر مستقلة تؤكد الادعاءات المهمة."),
  tr("Missing checks remain PENDING, not PASSED. Re-run the relevant tool when a dedicated detector or security provider is connected.","الفحوص غير المنفذة تظل معلّقة وليست ناجحة. أعد الفحص عند ربط أداة كشف أو مزود أمني متخصص.")
 ]);
 add(tr("Local image / video","الصورة / الفيديو المحلي"),reportData.media||[tr("Not checked in this session.","لم يتم الفحص في هذه الجلسة.")]);
 add("SafeLink",reportData.safeLink||[tr("Not checked in this session.","لم يتم الفحص في هذه الجلسة.")]);
 add("QR Shield",reportData.qr||[tr("No QR text has been analyzed.","لم يتم تحليل نص QR.")]);
 add(tr("QR image scan","فحص صورة QR"),reportData.qrImage||[tr("No QR image scan has been completed.","لم يكتمل فحص صورة QR.")]);

 // Explicit ten-part Smart Report Center index. Each section states what was actually checked.
 add(tr("1. Verification Summary","1. ملخص التحقق"),[
  hasVideo?tr("YouTube public video metadata: CHECKED.","بيانات فيديو YouTube العامة: تم الفحص."):tr("YouTube public video metadata: NOT CHECKED.","بيانات فيديو YouTube العامة: لم يتم الفحص."),
  tr("Security verdict: NOT CERTIFIED. Missing checks are pending, not passed.","الحكم الأمني: غير معتمد. الفحوص غير المنفذة معلّقة وليست ناجحة.")
 ]);
 add(tr("2. Channel & Video Identity","2. هوية القناة والفيديو"),[
  tr("Channel name: ","اسم القناة: ")+(y?.channelTitle||tr("Not available","غير متاح")),
  tr("Channel ID: ","معرّف القناة: ")+(y?.channelId||tr("Not available","غير متاح")),
  tr("Video ID: ","معرّف الفيديو: ")+(y?.videoId||tr("Not available","غير متاح")),
  tr("Identity match to the real-world owner: NOT ESTABLISHED.","مطابقة الهوية بالمالك الحقيقي: لم يتم إثباتها.")
 ]);
 add(tr("3. Video Details","3. تفاصيل الفيديو"),[
  tr("Title, publication date, duration and public statistics are shown in the Video details section above when returned by YouTube.","يتم عرض العنوان وتاريخ النشر والمدة والإحصاءات العامة في قسم تفاصيل الفيديو أعلاه عند إرجاعها من YouTube.")
 ]);
 add(tr("4. Image & Video Analysis","4. تحليل الصور والفيديو"),[
  reportData.media?tr("Local media analysis data is available in the Local image / video section above.","توجد بيانات تحليل الوسائط المحلية في قسم الصورة / الفيديو أعلاه."):tr("No local image/video analysis completed for this report.","لم يكتمل تحليل صورة أو فيديو محلي لهذا التقرير."),
  tr("Forensic authenticity or manipulation verdict: NOT ESTABLISHED.","الحكم الجنائي على الأصالة أو التلاعب: لم يتم إثباته.")
 ]);
 add(tr("5. Audio Analysis","5. تحليل الصوت"),[
  tr("Audio track inspection, speech analysis and audio/video synchronization: NOT ANALYZED.","فحص المسار الصوتي وتحليل الكلام ومزامنة الصوت والفيديو: لم يتم التحليل.")
 ]);
 add(tr("6. Source & Provenance","6. المصدر وسجل المنشأ"),[
  tr("YouTube metadata source: ","مصدر بيانات YouTube: ")+(y?.source||tr("Not available","غير متاح")),
  tr("EXIF / C2PA / Content Credentials validation: NOT PERFORMED by this report.","التحقق من EXIF / C2PA / بيانات المحتوى: لم ينفذه هذا التقرير."),
  tr("Embedded metadata, when present, is not proof of authenticity.","البيانات الوصفية المضمنة، إن وجدت، ليست دليلاً على الأصالة.")
 ]);
 add(tr("7. Link Safety","7. سلامة الرابط"),reportData.safeLink||[tr("SafeLink was NOT CHECKED for this report.","لم يتم فحص الرابط عبر SafeLink لهذا التقرير.")]);
 add(tr("8. Warnings & Risks","8. التحذيرات والمخاطر"),[
  tr("Malware scan: NOT PERFORMED; account compromise: NOT CHECKED; AI manipulation: NOT ANALYZED.","فحص البرمجيات الضارة: لم يُنفذ؛ اختراق الحساب: لم يتم التحقق؛ التلاعب بالذكاء الاصطناعي: لم يتم التحليل."),
  tr("No missing check is represented as a clean or safe result.","لا يتم عرض أي فحص غير منفذ على أنه نتيجة سليمة أو آمنة.")
 ]);
 add(tr("9. Recommendations","9. التوصيات"),[
  tr("Verify the publisher independently, review URLs before opening, avoid downloads and never share passwords or one-time codes through video links.","تحقق من الناشر بشكل مستقل، وراجع الروابط قبل فتحها، وتجنب التنزيلات ولا تشارك كلمات المرور أو رموز التحقق عبر روابط الفيديو."),
  tr("Seek independent corroboration for consequential claims.","ابحث عن مصادر مستقلة تؤكد الادعاءات المهمة.")
 ]);
 add(tr("10. Inspection Details","10. تفاصيل الفحص"),[
  tr("Report generated: ","وقت إنشاء التقرير: ")+generatedAt,
  tr("YouTube metadata received: ","وقت استلام بيانات YouTube: ")+(y?.checkedAt||tr("Not recorded","غير مسجل")),
  tr("Data is assembled locally from available app results; this report does not upload local media.","تُجمع البيانات محلياً من نتائج التطبيق المتاحة؛ ولا يرفع هذا التقرير الوسائط المحلية.")
 ]);
}
function go(id){screens.forEach(s=>s.hidden=s.id!==id);document.querySelectorAll("nav [data-go]").forEach(b=>b.setAttribute("aria-current",b.dataset.go===id?"page":"false"));if(id==="report")renderReport();window.scrollTo(0,0)}
document.getElementById("refreshReport").addEventListener("click",renderReport);
document.getElementById("settingsShortcut").addEventListener("click",()=>go("settings"));
document.getElementById("clearReportSnapshot").addEventListener("click",()=>{
 reportData.youtube=null;persistYoutubeReport();reportData.media=null;reportData.safeLink=null;reportData.qr=null;reportData.qrImage=null;
 lastYoutubeResult=null;try{localStorage.removeItem(REPORT_STORAGE_KEY);}catch{}renderReport();
 document.getElementById("settingsStatus").textContent=tr("Current report snapshot cleared. Run checks again to create a new report.","تم مسح نسخة التقرير الحالية. أعد الفحوص لإنشاء تقرير جديد.");
});
document.querySelectorAll("[data-go]").forEach(b=>b.addEventListener("click",()=>go(b.dataset.go)));
document.getElementById("language").addEventListener("click",()=>{lang=lang==="en"?"ar":"en";document.documentElement.lang=lang;document.documentElement.dir=lang==="ar"?"rtl":"ltr";document.getElementById("language").textContent=lang==="ar"?"English":"العربية";document.querySelectorAll("[data-en][data-ar]").forEach(el=>{if(el.tagName!=="INPUT"&&el.tagName!=="TEXTAREA")el.textContent=el.dataset[lang];});if(lastYoutubeResult)renderYoutubeResult(lastYoutubeResult);if(lastPreplayReport)renderPreplaySafetyReport(lastPreplayReport.raw,lastPreplayReport.metadata);});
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
 lastYoutubeResult=data;
 reportData.youtube={type:data.type,title:data.title||data.channelTitle,channelTitle:data.channelTitle,channelId:data.channelId,videoId:data.videoId,videoUrl:data.videoId?"https://www.youtube.com/watch?v="+encodeURIComponent(data.videoId):"",description:data.description||"",checkedAt:new Date().toISOString(),statistics:data.statistics||{},source:data.source,note:data.note};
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
 document.getElementById("createCheckReport").hidden=metadata.type!=="video"||!metadata.videoId;
}
function refreshYoutubePlayerAvailability(){
 const type=document.getElementById("youtubeType").value,raw=document.getElementById("youtubeUrl").value.trim(),player=document.getElementById("loadYoutubePlayer");
 validatedYoutubeVideoId=null;player.disabled=true;
 if(type!=="video"||!raw)return;
 try{validatedYoutubeVideoId=getYoutubeVideoId(raw);player.disabled=!validatedYoutubeVideoId;}
 catch{}
}
document.getElementById("youtubeUrl").addEventListener("input",()=>{lastYoutubeResult=null;reportData.youtube=null;persistYoutubeReport();cancelYoutubeRequest();refreshYoutubePlayerAvailability();resetYoutubePlayer();});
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
 cancelYoutubeRequest();resetYoutubePlayer();reportData.youtube=null;persistYoutubeReport();
 const type=document.getElementById("youtubeType").value,url=document.getElementById("youtubeUrl");
 url.placeholder=type==="video"?"https://www.youtube.com/watch?v=VIDEO_ID":"https://www.youtube.com/@channel";
 document.getElementById("youtubeResults").textContent="Verification results will appear here.";
 refreshYoutubePlayerAvailability();
});
document.getElementById("verifyYoutube").addEventListener("click",async()=>{
 const raw=document.getElementById("youtubeUrl").value.trim(),type=document.getElementById("youtubeType").value;
 const status=document.getElementById("youtubeStatus"),button=document.getElementById("verifyYoutube");
 cancelYoutubeRequest();lastYoutubeResult=null;reportData.youtube=null;persistYoutubeReport();lastVerifiedType=null;verifiedYoutubeVideoId=null;lastPreplayReport=null;const reportBox=document.getElementById("preplaySafetyReport");reportBox.replaceChildren();reportBox.hidden=true;document.getElementById("createCheckReport").hidden=true;document.getElementById("checkReportActions").hidden=true;document.getElementById("checkReportText").value="";refreshYoutubePlayerAvailability();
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
  lastVerifiedType=type;verifiedYoutubeVideoId=type==="video"?validatedYoutubeVideoId:null;renderYoutubeResult(data);renderPreplaySafetyReport(raw,data);refreshYoutubePlayerAvailability();status.textContent=tr("YouTube metadata retrieved. The report below lists what was and was not checked; it is not a malware or authenticity clearance.","تم جلب بيانات YouTube. يوضح التقرير أدناه ما تم فحصه وما لم يتم؛ ولا يُعد تصريحاً بخلو المحتوى من البرمجيات الضارة أو إثباتاً لأصالته.");
 }catch(e){
  if(requestId===youtubeRequestId)status.textContent=e.name==="AbortError"?tr("The request timed out. The server may be waking up; please try again.","انتهت مهلة الطلب. قد يكون الخادم قيد التشغيل؛ حاول مرة أخرى."): (e.message||tr("Could not connect to the VIRIFIXO server.","تعذر الاتصال بخادم VIRIFIXO."));
 }finally{
  clearTimeout(timer);if(requestId===youtubeRequestId){activeYoutubeRequest=null;button.disabled=false;button.textContent=tr("Check with VIRIFIXO","الفحص عبر VIRIFIXO");}
 }
});
function buildCheckReportText(){
 if(!lastYoutubeResult||lastYoutubeResult.type!=="video"||!verifiedYoutubeVideoId||verifiedYoutubeVideoId!==validatedYoutubeVideoId||!lastPreplayReport)return null;
 const data=lastYoutubeResult,s=data.statistics||{},stamp=new Date().toISOString(),ar=lang==="ar";
 const L=(en,arabic)=>ar?arabic:en;
 const canonicalUrl="https://www.youtube.com/watch?v="+encodeURIComponent(data.videoId);
 const lines=[
  L("VIRIFIXO — MEDIA CHECK REPORT","VIRIFIXO — تقرير فحص الوسائط"),
  L("Generated locally: ","تم الإنشاء محلياً: ")+stamp,
  L("Metadata checked at: ","وقت استلام بيانات الفحص: ")+(lastPreplayReport.checkedAt||L("NOT RECORDED","غير مسجل")),
  L("Scope: one public YouTube video; evidence summary, not a safety or authenticity certificate.","النطاق: فيديو YouTube عام واحد؛ ملخص أدلة وليس شهادة أمان أو أصالة."),
  "",
  L("VIDEO DETAILS","تفاصيل الفيديو"),
  L("Title: ","العنوان: ")+(data.title||L("NOT RETURNED","لم تُرجع البيانات")),
  L("Channel: ","القناة: ")+(data.channelTitle||L("NOT RETURNED","لم تُرجع البيانات")),
  L("Channel ID: ","معرّف القناة: ")+(data.channelId||L("NOT RETURNED","لم تُرجع البيانات")),
  L("Channel URL: ","رابط القناة: ")+(data.channelId&&/^UC[A-Za-z0-9_-]{22}$/.test(data.channelId)?"https://www.youtube.com/channel/"+data.channelId:L("NOT RETURNED","لم يُرجع")),
  L("Video ID: ","معرّف الفيديو: ")+data.videoId,
  L("Canonical video URL: ","رابط الفيديو المعتمد: ")+canonicalUrl,
  L("Published: ","تاريخ النشر: ")+(s.publishDate||L("NOT RETURNED","لم يُرجع")),
  L("Duration (seconds): ","المدة (بالثواني): ")+(s.durationSeconds??L("NOT RETURNED","لم يُرجع")),
  L("Views: ","المشاهدات: ")+(s.views??L("NOT RETURNED","لم يُرجع")),
  L("Likes: ","الإعجابات: ")+(s.likes??L("NOT RETURNED","لم يُرجع")),
  L("Comments: ","التعليقات: ")+(s.comments??L("NOT RETURNED","لم يُرجع")),
  L("Description: ","الوصف: ")+(data.description||L("NOT RETURNED","لم يُرجع")),
  L("Metadata source: ","مصدر البيانات: ")+(data.source||"YouTube Data API v3"),
  "",
  L("CHECK RESULTS","نتائج الفحص"),
  L("YouTube public metadata: COMPLETED","بيانات YouTube العامة: مكتمل"),
  L("Local URL-text review: ","مراجعة نص الرابط محلياً: ")+(lastPreplayReport.urlCheck||L("NOT CHECKED","لم يتم الفحص")),
  L("Antivirus / malware scan: NOT CHECKED — no antivirus scan is connected.","فحص الفيروسات والبرمجيات الضارة: لم يتم الفحص — لا توجد أداة مضاد فيروسات متصلة."),
  L("Channel/account compromise: NOT VERIFIED — public metadata cannot establish account security.","اختراق القناة/الحساب: لم يتم التحقق — البيانات العامة لا تثبت سلامة الحساب."),
  L("AI-generated/manipulated media: NOT CHECKED — no AI-origin detector is connected.","المحتوى المولّد/المعدّل بالذكاء الاصطناعي: لم يتم الفحص — لا توجد أداة متصلة."),
  L("Threat-intelligence provider: NOT CONNECTED.","مزود معلومات التهديدات: غير متصل."),
  "",
  L("LIMITATIONS","الحدود"),
  L("Public platform metadata does not prove video authenticity or publisher identity.","بيانات المنصة العامة لا تثبت أصالة الفيديو أو هوية الناشر."),
  L("No claim is made that the phone, video, URL destination, or account is virus-free or secure.","لا ندّعي خلو الهاتف أو الفيديو أو وجهة الرابط أو الحساب من الفيروسات أو المخاطر."),
  L("No local image/video file was included in this report or uploaded by this report action.","لم يُضمّن أي ملف صورة أو فيديو محلي في هذا التقرير، ولم يرفعه إجراء التقرير."),
  L("Playback is provided by YouTube's embedded player after the user chooses to open it.","يتم التشغيل عبر مشغل YouTube المضمّن بعد اختيار المستخدم."),
  "",
  L("VIRIFIXO is independent and is not affiliated with or endorsed by YouTube or Google.","VIRIFIXO مشروع مستقل وغير تابع لـ YouTube أو Google ولا يحظى بتأييدهما.")
 ];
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
 selectedMediaFile=mediaPicker.files?.[0]||null;reportData.media=null;
 const preview=document.getElementById("mediaPreview"),exif=document.getElementById("exifInfo"),frames=document.getElementById("videoFrames");
 preview.replaceChildren();exif.hidden=true;exif.textContent="";frames.hidden=true;document.getElementById("frameGrid").replaceChildren();
 if(objectUrl){URL.revokeObjectURL(objectUrl);objectUrl=null;}
 analyzeButton.disabled=!selectedMediaFile;
 if(!selectedMediaFile){mediaInfo.textContent="No file selected.";return;}
 mediaInfo.textContent="Selected: "+selectedMediaFile.name+" | Type: "+(selectedMediaFile.type||"unknown")+" | Size: "+(selectedMediaFile.size/1048576).toFixed(2)+" MB. Press Analyze to begin.";
});
analyzeButton.addEventListener("click",async()=>{
 const file=selectedMediaFile;
 if(!file)return;
 analyzeButton.disabled=true;
 mediaPicker.disabled=true;
 analyzeButton.textContent=lang==="ar"?"جارٍ التحليل…":"Analyzing…";
 const preview=document.getElementById("mediaPreview"),exif=document.getElementById("exifInfo"),frames=document.getElementById("videoFrames");
 preview.replaceChildren();exif.hidden=true;exif.textContent="";frames.hidden=true;document.getElementById("frameGrid").replaceChildren();
 if(objectUrl){URL.revokeObjectURL(objectUrl);objectUrl=null;}
 objectUrl=URL.createObjectURL(file);
 mediaInfo.textContent="Name: "+file.name+" | Type: "+(file.type||"unknown")+" | Size: "+(file.size/1048576).toFixed(2)+" MB";
 try{
  if(file.type.startsWith("image/")){
   const img=document.createElement("img");img.className="preview";img.src=objectUrl;img.alt="Local image preview";
   await new Promise((resolve,reject)=>{img.onload=resolve;img.onerror=()=>reject(new Error("Image preview could not be loaded."));});
   mediaInfo.textContent+=" | Dimensions: "+img.naturalWidth+" × "+img.naturalHeight;preview.appendChild(img);
   let exifLines=[];
   if(file.type==="image/jpeg"){exif.hidden=false;exifLines=readJpegExif(await file.arrayBuffer());exif.textContent="Local EXIF review: "+exifLines.join(" | ");}
   else{exif.hidden=false;exifLines=["EXIF reader currently supports JPEG files only."];exif.textContent="EXIF reader currently supports JPEG files only.";}
   reportData.media=["File: "+file.name,"Type: "+(file.type||"unknown"),"Size: "+(file.size/1048576).toFixed(2)+" MB","Dimensions: "+img.naturalWidth+" × "+img.naturalHeight,"EXIF: "+exifLines.join(" | "),"Malware scan: NOT PERFORMED","Authenticity: NOT ESTABLISHED"];
  }else if(file.type.startsWith("video/")){
   const video=document.createElement("video");video.className="preview";video.controls=true;video.playsInline=true;video.src=objectUrl;preview.appendChild(video);
   await sampleVideoFrames(video);
   reportData.media=["File: "+file.name,"Type: "+(file.type||"unknown"),"Size: "+(file.size/1048576).toFixed(2)+" MB","Duration: "+(Number.isFinite(video.duration)?video.duration.toFixed(2)+" seconds":"unavailable"),"Dimensions: "+video.videoWidth+" × "+video.videoHeight,"Sampled frames: "+document.querySelectorAll("#frameGrid img").length,"Malware scan: NOT PERFORMED","Audio analysis: NOT PERFORMED","Authenticity: NOT ESTABLISHED"];
  }else{mediaInfo.textContent+=" | Unsupported preview type.";}
 }catch(err){mediaInfo.textContent+=" | Analysis: "+(err.message||"Unable to analyze this file.");reportData.media=["Analysis incomplete: "+(err.message||"Unable to analyze this file."),"Malware scan: NOT PERFORMED"];}
 finally{mediaPicker.disabled=false;analyzeButton.disabled=!selectedMediaFile;analyzeButton.textContent=lang==="ar"?"تحليل الملف المحدد":"Analyze selected media";}
});
window.addEventListener("pagehide",()=>{if(objectUrl)URL.revokeObjectURL(objectUrl);});
