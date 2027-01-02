
"use strict";
const screens=[...document.querySelectorAll(".screen")];
let lang="en",objectUrl=null,lastYoutubeResult=null;
const tr=(en,ar)=>lang==="ar"?ar:en;
const reportData=window.VIRIFIXOReportData={youtube:null,youtubeError:null,media:null,mediaKind:null,c2pa:null,aiImage:null,aiVideo:null,safeLink:null,qr:null,qrImage:null,meta:null};
const MAX_SHA256_BYTES=64*1024*1024;
function beginReport(){
 const now=new Date(),iso=now.toISOString(),stamp=iso.replace(/[-:TZ.]/g,"").slice(0,14);
 const suffix=Math.random().toString(36).slice(2,8).toUpperCase();
 reportData.meta={id:"VF-"+stamp+"-"+suffix,scanStartedAt:iso,scanCompletedAt:null,reportCreatedAt:null,pdfExportStartedAt:null,pdfExportCompletedAt:null};
 return reportData.meta;
}
function completeReport(checkedAt){
 if(!reportData.meta)beginReport();
 const completedAt=checkedAt||new Date().toISOString();
 if(!reportData.meta.scanCompletedAt)reportData.meta.scanCompletedAt=completedAt;
 if(!reportData.meta.reportCreatedAt)reportData.meta.reportCreatedAt=new Date().toISOString();
 return reportData.meta;
}
function formatReportTimestamp(value){
 if(!value||!Number.isFinite(Date.parse(value)))return tr("NOT RECORDED","غير مسجل");
 return new Date(value).toLocaleString(lang==="ar"?"ar-SA":"en-GB",{
  year:"numeric",month:"2-digit",day:"2-digit",
  hour:"2-digit",minute:"2-digit",second:"2-digit",timeZoneName:"short"
 });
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
// Report snapshots remain in memory only and are cleared when the app page reloads or closes.
function clearReportExcept(keep){
 const keepKeys=new Set(Array.isArray(keep)?keep:[keep]);
 for(const key of ["youtube","youtubeError","media","mediaKind","c2pa","aiImage","aiVideo","safeLink","qr","qrImage"]){
  if(!keepKeys.has(key))reportData[key]=null;
 }
 reportData.meta=null;
}
window.VIRIFIXOClearReportExcept=clearReportExcept;
function renderReport(){
 const summary=document.getElementById("reportSummary"),details=document.getElementById("reportDetails");
 details.replaceChildren();summary.replaceChildren();
 const hasChecks=!!(reportData.youtube||reportData.youtubeError||reportData.media||reportData.c2pa||reportData.aiImage||reportData.aiVideo||reportData.safeLink||reportData.qr||reportData.qrImage);
 if(hasChecks&&reportData.meta&&!reportData.meta.reportCreatedAt)completeReport(reportData.meta.scanCompletedAt||reportData.youtube?.checkedAt||reportData.youtubeError?.checkedAt);
 const verdictLines=window.VIRIFIXOReportVerdicts.collect(reportData.safeLink,reportData.qr);
 const unsupportedQrText=!reportData.safeLink&&Array.isArray(reportData.qr)&&reportData.qr.some(line=>/^Type:\s*UNKNOWN_TEXT$/i.test(String(line)));
 const hasRisk=verdictLines.some(line=>{const value=String(line).slice(String(line).indexOf(":")+1).trim().toUpperCase();return (value==="REVIEW"&&!unsupportedQrText)||value==="HIGH_RISK"||value==="BLOCK"||value==="CAUTION"||value==="SENSITIVE"||value==="INVALID"||value==="REJECTED";});
 const parsedVerdicts=verdictLines.map(line=>String(line).slice(String(line).indexOf(":")+1).trim().toUpperCase());
 const limitedClear=parsedVerdicts.includes("NO_OBVIOUS_FLAGS")||parsedVerdicts.includes("SAFE");
 const onlyError=!!reportData.youtubeError&&!reportData.youtube&&!reportData.media&&!reportData.c2pa&&!reportData.aiImage&&!reportData.aiVideo&&!reportData.safeLink&&!reportData.qr&&!reportData.qrImage;
 const hasUrlReview=!!(reportData.safeLink||reportData.qr);
 let coreResultDetails=[];
 const youtubeOnly=!!reportData.youtube&&!reportData.media&&!hasUrlReview;
 const youtubeVideoOnly=youtubeOnly&&reportData.youtube.type==="video";
 const youtubeChannelOnly=youtubeOnly&&reportData.youtube.type==="channel";
 const mediaOnly=!!reportData.media&&!reportData.youtube&&!hasUrlReview;
 const limitedUrlClear=hasUrlReview&&limitedClear;
 const outcome=document.createElement("strong"),next=document.createElement("p");
 outcome.textContent=!hasChecks?tr("NO RESULT YET — run a check to get findings.","لا توجد نتيجة بعد — ابدأ الفحص للحصول على معلومات.")
  :onlyError?tr("CHECK FAILED — no conclusion is available.","فشل الفحص — لا توجد نتيجة يمكن الاعتماد عليها.")
  :unsupportedQrText?tr("REVIEW NEEDED — UNSUPPORTED QR TEXT; NO THREAT CONFIRMED","يتطلب المراجعة — نص QR غير مدعوم؛ لم يتم تأكيد وجود تهديد")
  :hasRisk?tr("WARNING — review the risk indicators before opening or sharing.","تحذير — راجع مؤشرات الخطر قبل الفتح أو المشاركة.")
  :youtubeVideoOnly?tr("PUBLIC VIDEO METADATA ONLY — SAFETY AND AUTHENTICITY NOT VERIFIED","بيانات فيديو عامة فقط — الأمان والأصالة غير متحقق منهما")
  :youtubeChannelOnly?tr("PUBLIC CHANNEL DETAILS ONLY — ACCOUNT OWNERSHIP NOT VERIFIED","بيانات القناة العامة فقط — ملكية الحساب غير متحقق منها")
  :mediaOnly?tr("FILE REVIEW ONLY — VIRUS AND AI SCANS NOT PERFORMED","مراجعة ملف فقط — لم يُفحص ضد الفيروسات أو التلاعب بالذكاء الاصطناعي")
  :limitedUrlClear?tr("NO OBVIOUS URL FLAGS — LIMITED CHECK ONLY","لم تظهر مؤشرات واضحة في الرابط — فحص محدود فقط")
  :tr("LIMITED REVIEW — see the findings below","مراجعة محدودة — راجع النتائج أدناه");
 next.textContent=!hasChecks?tr("Choose the item you want to check, then run its analysis.","اختر العنصر الذي تريد فحصه ثم ابدأ التحليل.")
  :onlyError?tr("Retry the check when the connection is available. A failed request is not a safe result.","أعد الفحص عند توفر الاتصال. فشل الطلب لا يعني أن المحتوى آمن.")
  :unsupportedQrText?tr("This payload is not a recognized web URL or supported QR format. Do not open or execute it automatically. This does not establish malware or phishing.","هذا المحتوى ليس رابط ويب معروفاً أو صيغة QR مدعومة. لا تفتحه أو تنفذه تلقائياً. وهذا لا يثبت وجود فيروس أو تصيد.")
  :hasRisk?tr("Pause before opening or sharing. Review the exact indicators and verify the source independently.","توقف قبل الفتح أو المشاركة. راجع المؤشرات المحددة وتحقق من المصدر بشكل مستقل.")
  :youtubeVideoOnly?tr("The report identifies public publisher details only. It does not scan the video or link for malware, or detect AI edits.","يعرض التقرير بيانات الناشر العامة فقط. لا يفحص الفيديو أو الرابط ضد البرمجيات الضارة ولا يكشف تعديلات الذكاء الاصطناعي.")
  :youtubeChannelOnly?tr("Public channel fields do not verify account ownership, account security, or the identity of the original creator.","بيانات القناة العامة لا تثبت ملكية الحساب أو أمانه أو هوية صانع المحتوى الأصلي.")
  :mediaOnly?tr("File metadata and SHA-256 do not prove a file is safe or original. No antivirus or AI-manipulation detector ran.","البيانات الوصفية وبصمة SHA-256 لا تثبتان أن الملف آمن أو أصلي. لم يعمل فحص مضاد فيروسات أو كاشف تلاعب بالذكاء الاصطناعي.")
  :limitedUrlClear?tr("Only limited URL/QR text patterns were reviewed. No antivirus scan or destination reputation check was performed.","تمت مراجعة أنماط نص الرابط أو QR المحدودة فقط. لم يُنفذ فحص فيروسات أو فحص لسمعة وجهة الرابط.")
  :tr("Open the findings below to see what was actually checked and what remains unknown.","افتح النتائج أدناه لمعرفة ما تم فحصه فعلياً وما لا يزال غير معروف.");
 summary.append(outcome);
 if(hasChecks)summary.append(next);
 const safetyCards=document.getElementById("safetyStatusCards");
 if(safetyCards){
  safetyCards.replaceChildren();
  const dangerVerdict=parsedVerdicts.some(value=>value==="HIGH_RISK"||value==="BLOCK");
  const warningVerdict=parsedVerdicts.some(value=>["REVIEW","CAUTION","SENSITIVE","INVALID","REJECTED"].includes(value));
  const urlTone=dangerVerdict?"danger":warningVerdict?"warning":"unknown";
  const y=reportData.youtube,video=!!(y&&y.type==="video"),channel=!!(y&&y.type==="channel"),stats=(y&&y.statistics)||{};
  const localKind=reportData.mediaKind||"unknown";
  const hasLocalMedia=!!reportData.media;
  const audioRelevant=video||localKind==="video";
  const imageVideoRelevant=video||hasLocalMedia;
  const sourceFacts=y?[
   video&&y.title?tr("Video: ","الفيديو: ")+y.title:null,
   y.channelTitle?(video?tr("Published by: ","حساب النشر: "):tr("Channel: ","القناة: "))+y.channelTitle:null,
   video&&stats.publishDate?tr("Published on: ","تاريخ النشر: ")+stats.publishDate:null,
   !video&&stats.subscribers!=null?tr("Public subscribers: ","المشتركون المعلنون: ")+stats.subscribers:null
  ].filter(Boolean).join(" · "):"";
  const sourceCaveat=tr("Public platform details do not prove account ownership or original authorship.","البيانات العامة للمنصة لا تثبت ملكية الحساب أو هوية صانع المحتوى الأصلي.");
  const sourceSummary=y?[
   y.channelTitle?(video?tr("Published by: ","حساب النشر: "):tr("Channel: ","القناة: "))+y.channelTitle:null,
   video&&stats.publishDate?tr("Published: ","تاريخ النشر: ")+stats.publishDate:null
  ].filter(Boolean).join(" · "):"";
  const audioItem=audioRelevant
   ?{state:tr("NOT ANALYZED","لم يتم تحليل الصوت"),detail:tr("The audio track was not analyzed for synthetic speech, voice cloning, edits, or authenticity.","لم يتم تحليل المسار الصوتي لاكتشاف الصوت الاصطناعي أو استنساخ الصوت أو التعديلات أو الأصالة.")}
   :!hasLocalMedia
    ?{state:tr("NOT APPLICABLE","لا ينطبق"),detail:tr("This check did not include an audio or video media file.","لم يتضمن هذا الفحص ملفاً صوتياً أو مرئياً.")}
    :{state:tr("NOT CHECKED","لم يتم الفحص"),detail:tr("No audio analysis has been performed.","لم يتم إجراء تحليل للصوت.")};
  const aiImage=reportData.aiImage,aiVideo=reportData.aiVideo;
   const aiScore=Number.isFinite(aiImage?.probability)?(aiImage.probability*100).toFixed(1)+"%":"";
   const videoScore=Number.isFinite(aiVideo?.meanProbability)?(aiVideo.meanProbability*100).toFixed(1)+"%":"";
   const c2paAiNote=reportData.c2pa?.aiDeclared?tr("C2PA record also contains a trainedAlgorithmicMedia declaration; C2PA validation state: ","يحتوي سجل C2PA أيضاً على تصريح trainedAlgorithmicMedia؛ حالة التحقق: ")+(reportData.c2pa.status||"UNKNOWN")+".":"";
   const imageVideoItem=imageVideoRelevant
    ?localKind==="image"&&aiImage?.performed
     ?{state:tr("AI IMAGE SCREENING PERFORMED — FULL AUTHENTICITY NOT ESTABLISHED","تم فحص مؤشرات AI للصورة — لم تثبت الأصالة الكاملة"),detail:tr("Detectra evaluated this still image for AI-generation signals. It does not prove that the image is original, unedited, or factually truthful.","قيّم Detectra هذه الصورة الثابتة بحثاً عن مؤشرات التوليد بالذكاء الاصطناعي. هذا لا يثبت أن الصورة أصلية أو غير معدلة أو أن محتواها صحيح.")}
     :localKind==="video"&&aiVideo?.performed
      ?{state:tr("VIDEO FRAME AI SCREENING PERFORMED — DEEPFAKE NOT ESTABLISHED","تم فحص إطارات الفيديو بحثاً عن مؤشرات AI — لم يتم إثبات التزييف العميق"),detail:tr("Detectra screened ","فحص Detectra عدد ")+aiVideo.framesSampled+tr(" sampled frames. This is an image model applied to video frames, not a dedicated face-swap/deepfake detector; its image thresholds are not calibrated for video. Audio was not analyzed."," إطاراً مأخوذاً من الفيديو. هذا نموذج صور مطبق على إطارات فيديو، وليس كاشفاً متخصصاً لتبديل الوجوه أو التزييف العميق؛ عتبات الصور غير معايرة للفيديو. لم يتم تحليل الصوت.")}
      :{state:tr("CONTENT NOT FULLY ANALYZED","لم يتم تحليل المحتوى بالكامل"),detail:localKind==="image"?tr("The selected image was previewed and its supported metadata and embedded C2PA record may have been inspected; complete visual authenticity and manipulation are not established.","تمت معاينة الصورة وربما فحص بياناتها وسجل C2PA المضمن، لكن لم يتم إثبات أصالتها المرئية أو خلوها من التلاعب.") :tr("The selected video was previewed or sampled only. Full video authenticity and face-deepfake detection were not established.","تمت معاينة الفيديو أو أخذ عينات منه فقط. لم يتم إثبات أصالة الفيديو بالكامل أو كشف التزييف العميق للوجوه.")}
    :!hasLocalMedia?{state:tr("NOT APPLICABLE","لا ينطبق"),detail:tr("This check reviewed public metadata or a URL/QR payload, not visual media content.","راجع هذا الفحص بيانات عامة أو نص رابط أو QR، وليس محتوى مرئياً.")}
     :{state:tr("NOT VERIFIED","لم يتم التحقق"),detail:tr("No visual-content authenticity analysis has been performed.","لم يتم إجراء تحليل لأصالة المحتوى المرئي.")};
   const aiItem=!imageVideoRelevant
    ?{state:tr("NOT APPLICABLE","لا ينطبق"),detail:tr("This check did not analyze an image, video, or audio media file for AI generation or manipulation.","لم يحلل هذا الفحص ملف صورة أو فيديو أو صوت لاكتشاف التوليد أو التلاعب بالذكاء الاصطناعي.")}
    :localKind==="video"&&aiVideo?.performed
     ?{tone:aiVideo.status==="VIDEO_FRAMES_AI_SIGNAL"?"warning":"neutral",state:(aiVideo.status==="VIDEO_FRAMES_AI_SIGNAL"?tr("HIGH IMAGE-MODEL SCORES IN SAMPLED FRAMES — ","درجات مرتفعة لنموذج الصور في الإطارات — "):aiVideo.status==="VIDEO_FRAMES_NO_STRONG_SIGNAL"?tr("NO STRONG AI SIGNAL IN SAMPLED FRAMES — ","لا توجد إشارة AI قوية في الإطارات — "):tr("VIDEO FRAME SCREENING INCONCLUSIVE — ","فحص إطارات الفيديو غير حاسم — "))+videoScore,detail:tr("Detectra v3 screened ","فحص Detectra v3 عدد ")+aiVideo.framesSampled+tr(" frames; "," إطاراً؛ ")+aiVideo.framesFlagged+tr(" frames reached the image-model 0.65 threshold. Mean score: "," إطارات بلغت عتبة نموذج الصور 0.65. متوسط الدرجة: ")+videoScore+tr(". This is not a dedicated video deepfake detector and its image thresholds are not validated for video. No audio analysis was performed.",". هذا ليس كاشف فيديو متخصصاً للتزييف العميق، وعتبات الصور غير معتمدة للفيديو. لم يتم تحليل الصوت.")}
     :localKind==="video"&&aiVideo?.status==="USER_DECLINED_MODEL_DOWNLOAD"
      ?{state:tr("VIDEO AI SCREENING NOT RUN — DOWNLOAD DECLINED","لم يتم فحص AI للفيديو — تم رفض التنزيل"),detail:tr("The one-time 43.7 MB model download was not approved; no video-frame inference was performed.","لم تتم الموافقة على تنزيل النموذج لمرة واحدة بحجم 43.7 ميجابايت؛ لم يتم فحص إطارات الفيديو.")}
      :aiImage?.performed&&aiImage.status==="AI_LIKELY_MODEL_SIGNAL"
       ?{tone:"warning",state:tr("AI-LIKELY MODEL SIGNAL — ","مؤشر نموذج يرجح AI — ")+aiScore,detail:tr("Detectra v3 returned a model score of ","أعاد Detectra v3 درجة نموذج قدرها ")+aiScore+tr(" at a 0.65 AI-likely threshold; scores at or below 0.35 are low-signal and the middle band is inconclusive. This is a screening signal, not proof. "," عند عتبة ترجيح 0.65؛ الدرجات 0.35 أو أقل إشارة منخفضة، والمنطقة الوسطى غير حاسمة. هذه إشارة فحص وليست إثباتاً قاطعاً. ")+c2paAiNote}
       :aiImage?.performed&&aiImage.status==="NO_STRONG_AI_SIGNAL"
        ?{state:tr("NO STRONG AI SIGNAL — ","لا توجد إشارة AI قوية — ")+aiScore,detail:tr("The model score is below the screening threshold. This does not prove human origin, authenticity, or absence of manipulation. ","درجة النموذج أقل من عتبة الفحص. هذا لا يثبت الأصل البشري أو الأصالة أو غياب التلاعب. ")+c2paAiNote}
        :aiImage?.performed&&aiImage.status==="INCONCLUSIVE"
         ?{state:tr("AI SCREENING INCONCLUSIVE — ","فحص AI غير حاسم — ")+aiScore,detail:tr("The model score is between the low-signal and AI-likely bands. Human review or additional evidence is needed. ","درجة النموذج بين نطاق الإشارة المنخفضة ونطاق ترجيح AI. يلزم فحص بشري أو أدلة إضافية. ")+c2paAiNote}
         :aiImage?.status==="USER_DECLINED_MODEL_DOWNLOAD"
          ?{state:reportData.c2pa?.aiDeclared?((["VALID","TRUSTED"].includes(reportData.c2pa.status))?tr("AI ORIGIN DECLARED IN C2PA — DETECTRA NOT RUN","تم التصريح بأصل AI في سجل C2PA — لم يعمل Detectra"):tr("UNVERIFIED AI DECLARATION IN C2PA — DETECTRA NOT RUN","تصريح AI غير متحقق منه في C2PA — لم يعمل Detectra")):tr("AI MODEL NOT RUN — DOWNLOAD DECLINED","لم يعمل نموذج AI — تم رفض التنزيل"),detail:tr("The 43.7 MB model download was not approved. No Detectra inference was performed.","لم تتم الموافقة على تنزيل النموذج بحجم 43.7 ميجابايت. لم يتم إجراء استدلال Detectra.")+" "+c2paAiNote}
          :reportData.c2pa?.aiDeclared&&["VALID","TRUSTED"].includes(reportData.c2pa.status)
           ?{state:tr("AI ORIGIN DECLARED IN C2PA RECORD","تم التصريح بأصل AI في سجل C2PA"),detail:tr("The embedded C2PA record declares trainedAlgorithmicMedia. Its integrity state is ","يصرح سجل C2PA المضمن بأن المحتوى مولد بالذكاء الاصطناعي. حالة سلامة السجل هي ")+reportData.c2pa.status+tr("; this is a provenance claim, not an independent AI detector or proof of truth.","؛ وهذا تصريح مصدر وليس كاشف AI مستقلاً أو إثباتاً لصحة المحتوى.")}
           :reportData.c2pa?.aiDeclared
            ?{tone:"warning",state:tr("UNVERIFIED AI DECLARATION IN C2PA","تصريح AI غير متحقق منه في C2PA"),detail:tr("The C2PA record contains an AI-origin declaration but its integrity state is not validated: ","يحتوي سجل C2PA على تصريح بأصل AI لكن سلامة السجل غير مثبتة: ")+reportData.c2pa.status}
            :{state:tr("NOT VERIFIED","لم يتم التحقق"),detail:tr("No AI screening result is available. Absence of a C2PA declaration does not prove human origin.","لا تتوفر نتيجة لفحص AI. غياب تصريح C2PA لا يثبت الأصل البشري.")};
   const intrusionItem={state:tr("NOT CHECKED","لم يتم الفحص"),detail:tr("VIRIFIXO did not inspect your device, accounts, sessions, or network for intrusion, and cannot identify a hacker from a YouTube video URL.","لم يفحص VIRIFIXO جهازك أو حساباتك أو جلسات الدخول أو شبكتك لاكتشاف الاختراق، ولا يمكنه تحديد هوية مخترق من رابط فيديو YouTube.")};
  const malwareItem={state:tr("NOT SCANNED","لم يتم الفحص"),detail:mediaOnly?tr("No antivirus or malware engine scanned this selected file.","لم يفحص أي محرك مضاد للفيروسات أو البرمجيات الضارة هذا الملف المحدد."):tr("No antivirus or malware engine scanned this media or destination. A URL-text review is not a virus scan.","لم يفحص هذا المحتوى أو وجهته أي محرك مضاد للفيروسات أو البرمجيات الضارة. مراجعة نص الرابط ليست فحصاً للفيروسات.")};
  const linkItem=hasUrlReview
   ?dangerVerdict
    ?{tone:"danger",state:tr("HIGH-RISK INDICATOR","مؤشر خطر مرتفع"),detail:tr("The limited URL/QR review returned a high-risk or block indicator. Do not treat this as a full malware scan.","أظهرت مراجعة الرابط أو QR المحدودة مؤشراً عالي الخطورة أو حظراً. هذا ليس فحصاً شاملاً للبرمجيات الضارة.")}
    :warningVerdict
     ?{tone:"warning",state:tr("REVIEW NEEDED","يتطلب المراجعة"),detail:tr("The limited URL/QR review found indicators that need attention. Destination reputation and page contents were not scanned.","وجدت مراجعة الرابط أو QR المحدودة مؤشرات تستدعي الانتباه. لم تُفحص سمعة الوجهة أو محتويات الصفحة.")}
     :unsupportedQrText
      ?{state:tr("UNSUPPORTED QR TEXT — NOT A THREAT VERDICT","نص QR غير مدعوم — ليست نتيجة تهديد"),detail:tr("The payload format is not recognized. No malware or phishing conclusion can be drawn from this result.","صيغة المحتوى غير معروفة. لا يمكن استنتاج وجود برمجية ضارة أو تصيد من هذه النتيجة.")}
     :limitedClear
      ?{state:tr("NO OBVIOUS FLAGS — LIMITED CHECK","لا مؤشرات واضحة — فحص محدود"),detail:tr("No obvious flags were found in the limited URL/QR text check. This does not prove the destination is safe.","لم تظهر مؤشرات واضحة في فحص نص الرابط أو QR المحدود. هذا لا يثبت أن الوجهة آمنة.")}
      :{state:tr("LIMITED REVIEW","مراجعة محدودة"),detail:tr("The URL/QR review did not establish a clear safety result. Destination reputation and page contents were not checked.","لم تحسم مراجعة الرابط أو QR نتيجة الأمان. لم تُفحص سمعة الوجهة أو محتويات الصفحة.")}
   :reportData.qrImage
    ?{state:tr("QR DECODED — LINK NOT CHECKED","تم فك QR — الرابط لم يُفحص"),detail:tr("The QR image was decoded, but its destination was not checked by SafeLink.","تم فك صورة QR، لكن لم يتم فحص وجهتها بواسطة SafeLink.")}
    :{state:tr("NOT CHECKED","لم يتم الفحص"),detail:tr("No URL or QR security review has been run for this report.","لم يتم إجراء مراجعة أمان للرابط أو QR في هذا التقرير.")};
  linkItem.detail+=" "+tr("Account compromise is not checked or monitored.","لم يتم فحص اختراق الحساب أو مراقبته.");
  const publisherDetails=[
   tr("Publisher / public account name: ","اسم الناشر / الحساب العام: ")+(y&&y.channelTitle?y.channelTitle:tr("NOT IDENTIFIED","لم يتم تحديده")),
   tr("Public Facebook page/profile: ","صفحة / حساب فيسبوك العام: ")+tr("NOT FOUND OR NOT VERIFIED","لم يتم العثور عليه أو التحقق منه"),
   tr("Public business/contact phone: ","رقم هاتف التواصل المنشور علناً: ")+tr("NOT FOUND OR NOT VERIFIED","غير متاح علناً أو لم يتم التحقق منه"),
   tr("Original creator identity: ","هوية صانع المحتوى الأصلي: ")+tr("NOT VERIFIED","لم يتم التحقق منها")
  ].join(" · ");
  const c2pa=reportData.c2pa;
  const c2paSource=c2pa?.manifestFound
   ?{tone:c2pa.status==="INVALID"?"warning":"unknown",state:c2pa.status==="TRUSTED"?tr("C2PA SIGNATURE TRUSTED","توقيع C2PA موثوق"):c2pa.status==="VALID"?tr("C2PA INTEGRITY VALID — SIGNER NOT TRUSTED","سلامة C2PA صحيحة — الناشر غير موثوق"):tr("C2PA MANIFEST INVALID OR INCOMPLETE","بيان C2PA غير صالح أو غير مكتمل"),summary:c2pa.claimGenerator||tr("Content Credentials present","بيانات اعتماد المحتوى موجودة"),detail:tr("C2PA manifest found in the selected image. Validation state: ","تم العثور على بيان C2PA داخل الصورة المحددة. حالة التحقق: ")+c2pa.status+" · "+tr("Claim generator: ","منشئ البيان: ")+(c2pa.claimGenerator||"NOT PROVIDED")+" · "+tr("Signature issuer: ","جهة إصدار التوقيع: ")+(c2pa.signature?.issuer||"NOT PROVIDED")+" · "+tr("Signature time: ","وقت التوقيع: ")+(c2pa.signature?.time||"NOT PROVIDED")+" · "+tr("This verifies only the embedded provenance record according to the SDK result; it does not prove real-world identity or that the visible scene is truthful.","هذا يتحقق من سجل المصدر المضمن وفق نتيجة SDK فقط؛ ولا يثبت الهوية الواقعية أو صحة المشهد الظاهر.")}
   :null;
  const sourceItem=y
   ?{tone:"unknown",state:tr("PUBLIC PUBLISHER IDENTIFIED","تم تحديد حساب النشر العام"),summary:sourceSummary,detail:(sourceFacts?sourceFacts+" · ":"")+publisherDetails+" · "+sourceCaveat}
   :c2paSource
    ?c2paSource
    :hasLocalMedia
     ?{state:c2pa?.status==="NO_EMBEDDED_CREDENTIALS"?tr("NO EMBEDDED C2PA CREDENTIALS FOUND","لم يتم العثور على بيانات C2PA مضمنة"):tr("LOCAL FILE — PUBLISHER NOT IDENTIFIED","ملف محلي — لم يتم تحديد الناشر"),detail:tr("Only the selected file metadata and supported embedded provenance were reviewed locally. Publisher identity and original-source identity were not independently established.","تمت مراجعة بيانات الملف وسجل المصدر المضمن المدعوم محلياً فقط. لم يتم إثبات هوية الناشر أو المصدر الأصلي بصورة مستقلة.")+" "+publisherDetails}
    :{state:tr("NOT IDENTIFIED","لم يتم تحديد المصدر"),detail:tr("No public publishing-source details were retrieved for this item.","لم يتم استرجاع بيانات عامة عن مصدر نشر هذا العنصر.")+" "+publisherDetails};
  const items=[
   {key:"audio",label:tr("AUDIO","الصوت"),tone:"unknown",...audioItem},
   {key:"visual",label:tr("IMAGE / VIDEO CONTENT","محتوى الصورة / الفيديو"),tone:"unknown",...imageVideoItem},
   {key:"ai",label:tr("AI / DEEPFAKE / MANIPULATION","الذكاء الاصطناعي / التزييف / التركيب"),tone:"unknown",...aiItem},
   {key:"malware",label:tr("VIRUSES / MALWARE","الفيروسات / البرمجيات الضارة"),tone:"unknown",...malwareItem},
   {key:"link",label:tr("LINK / PHISHING","الرابط / التصيد"),tone:linkItem.tone||"unknown",...linkItem},
   {key:"intrusion",label:tr("HACKER / ACCOUNT / DEVICE INTRUSION","الهاكر / اختراق الحساب أو الجهاز"),tone:"unknown",...intrusionItem},
   {key:"source",label:tr("PUBLISHER / PUBLIC FACEBOOK / PHONE","الناشر / فيسبوك العام / رقم الهاتف"),tone:sourceItem.tone||"unknown",...sourceItem}
  ];
  const visibleItems=mediaOnly?items.filter(item=>item.key!=="link"&&(localKind!=="image"||item.key!=="audio")):items;
  if(mediaOnly&&localKind==="image"){const visual=visibleItems.find(item=>item.key==="visual");if(visual)visual.label=tr("IMAGE","الصورة");}
  if(mediaOnly&&localKind==="video"){const visual=visibleItems.find(item=>item.key==="visual");if(visual)visual.label=tr("VIDEO","الفيديو");}
  coreResultDetails=visibleItems.map(item=>item.label+": "+item.detail);
  for(const item of visibleItems){
   const card=document.createElement("article"),label=document.createElement("strong"),state=document.createElement("span");
   card.className="safety-status-card safety-status-"+item.tone;card.dataset.category=item.key;card.dataset.detail=item.detail;
   label.textContent=item.label;state.className="safety-status-value";state.textContent=item.state;
   card.append(label,state);
   if(item.summary){const summaryLine=document.createElement("small");summaryLine.textContent=item.summary;card.appendChild(summaryLine);}
   safetyCards.appendChild(card);
  }
 }
  summary.classList.toggle("risk-review",hasRisk||onlyError);
 const reportShortcut=document.getElementById("createCheckReport");if(reportShortcut)reportShortcut.hidden=!hasChecks;
 function add(title,lead,lines){
  const card=document.createElement("details"),head=document.createElement("summary"),body=document.createElement("p");
  card.className="card";head.textContent=title+" — "+localizeEvidenceLine(lead);body.textContent=(lines||[]).map(localizeEvidenceLine).join("\n");body.style.whiteSpace="pre-line";
  card.append(head,body);details.appendChild(card);
 }
 if(coreResultDetails.length)add(tr("Core result explanations","شرح النتائج الأساسية"),tr("Coverage and limitations","نطاق الفحص والحدود"),coreResultDetails);
  if(hasChecks&&reportData.meta){
   const meta=reportData.meta;
   add(tr("Report information","معلومات التقرير"),tr("Separate timestamps","توقيتات منفصلة"),[
    tr("Report ID: ","معرّف التقرير: ")+meta.id,
    tr("Scan started at: ","وقت بدء الفحص: ")+formatReportTimestamp(meta.scanStartedAt),
    tr("Scan completed at: ","وقت اكتمال الفحص: ")+formatReportTimestamp(meta.scanCompletedAt),
    tr("Report created at: ","وقت إنشاء التقرير: ")+formatReportTimestamp(meta.reportCreatedAt),
    ...(meta.pdfExportStartedAt?[tr("PDF export started at: ","وقت بدء تصدير PDF: ")+formatReportTimestamp(meta.pdfExportStartedAt)]:[]),
    ...(meta.pdfExportCompletedAt?[tr("PDF export completed at: ","وقت اكتمال تصدير PDF: ")+formatReportTimestamp(meta.pdfExportCompletedAt)]:[])
   ]);
  }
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
   ...(y.description?(()=>{
    const evidence=window.VIRIFIXOYouTubeDescriptionLinks?.toEvidence(y.description)||{characterCount:y.description.length,links:[],scope:"LOCAL_URL_TEXT_ONLY"};
    const found=evidence.links;
    return [
     tr("Description text length: ","طول نص الوصف: ")+evidence.characterCount+tr(" characters; full description intentionally omitted from the report."," حرفاً؛ تم استبعاد نص الوصف الكامل من التقرير عمداً."),
     found.length?tr("Description URL findings: ","نتائج روابط الوصف: ")+found.length:tr("Description URLs: ","روابط الوصف: ")+tr("No HTTP(S) URLs detected in the returned description text.","لم يتم العثور على روابط HTTP(S) في نص الوصف المستلم."),
     ...found.flatMap(item=>[
      tr("Description link host: ","نطاق رابط الوصف: ")+item.host,
      tr("Local URL-text verdict: ","نتيجة تحليل نص الرابط المحلي: ")+item.verdict,
      ...item.flags.map(flag=>tr("URL indicator: ","مؤشر الرابط: ")+flag.code+" — "+flag.detail)
     ]),
     ...(found.length?[tr("Description URL check scope: ","نطاق فحص روابط الوصف: ")+tr("Local URL text only; no DNS, reputation, redirects, page content, or antivirus scan.","تحليل محلي لنص الرابط فقط؛ دون DNS أو سمعة أو تتبع تحويلات أو محتوى الصفحة أو فحص فيروسات.")]:[])
    ];
   })():[]),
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
  add(tr("SafeLink","فحص الرابط"),lines[0]||tr("Local URL review completed.","اكتملت مراجعة الرابط محلياً."),lines);
 }
 if(reportData.qr){
  const lines=Array.isArray(reportData.qr)?reportData.qr:[String(reportData.qr)];
  add(tr("QR Shield","درع QR"),lines[0]||tr("QR text review completed.","اكتملت مراجعة نص QR."),lines);
 }
 if(reportData.qrImage){
  const lines=Array.isArray(reportData.qrImage)?reportData.qrImage:[String(reportData.qrImage)];
  add(tr("QR image scan","فحص صورة QR"),lines[0]||tr("Local image decoding completed.","اكتمل فك الصورة محلياً."),lines);
 }

 const localImageOnly=mediaOnly&&reportData.mediaKind==="image";
 const localVideoOnly=mediaOnly&&reportData.mediaKind==="video";
 const aiScreeningSummary=reportData.aiImage?.performed
  ?tr("Detectra v3 AI image screening: ","فحص Detectra v3 لمؤشرات AI: ")+reportData.aiImage.status+" ("+(Number.isFinite(reportData.aiImage.probability)?(reportData.aiImage.probability*100).toFixed(1)+"%":"score unavailable")+")"
  :tr("AI-generated image detection: NOT ANALYZED.","كشف الصور المولدة بالذكاء الاصطناعي: لم يتم التحليل.");
 const notPerformedLines=localImageOnly
  ?[
   tr("Virus / malware scan: NOT PERFORMED.","فحص الفيروسات والبرمجيات الضارة: لم يُنفذ."),
   aiScreeningSummary,
   tr("Composite image / visual manipulation analysis: NOT FULLY ANALYZED; Detectra is a single-image AI screening model.","تحليل الصور المركبة أو التلاعب البصري: لم يُحلل بالكامل؛ Detectra نموذج فحص AI للصورة الثابتة فقط."),
   tr("Image authenticity and original authorship: NOT ESTABLISHED.","أصالة الصورة وهوية منشئها الأصلي: لم يتم إثباتهما.")
  ]
  :localVideoOnly
   ?[
    tr("Virus / malware scan: NOT PERFORMED.","فحص الفيروسات والبرمجيات الضارة: لم يُنفذ."),
    tr("Audio / synthetic speech analysis: NOT PERFORMED.","تحليل الصوت أو الكلام الاصطناعي: لم يُنفذ."),
    tr("AI-generated video / visual manipulation detection: NOT ANALYZED.","كشف الفيديو المولد بالذكاء الاصطناعي أو التلاعب البصري: لم يتم التحليل."),
    tr("Video authenticity and original authorship: NOT ESTABLISHED.","أصالة الفيديو وهوية منشئه الأصلي: لم يتم إثباتهما.")
   ]
   :[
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
   ];
 add(tr("Checks not performed","فحوص لم تُنفذ"),tr("These are pending checks, not clean results.","هذه فحوص معلّقة وليست نتائج سليمة."),notPerformedLines);
 add(tr("Evidence limitations","حدود الأدلة"),tr("Evidence, not assumptions.","أدلة، لا افتراضات."),[
  ...(mediaOnly?[]:[
   tr("YouTube metadata describes public platform fields; it does not prove video authenticity, publisher identity, or account security.","بيانات YouTube تصف الحقول العامة للمنصة؛ ولا تثبت أصالة الفيديو أو هوية الناشر أو أمان الحساب."),
   tr("SafeLink and QR Shield provide local indicators only; they do not contact destinations or provide antivirus protection.","يقدم SafeLink وQR Shield مؤشرات محلية فقط؛ ولا يتصلان بوجهات الروابط ولا يوفران حماية مضاد فيروسات."),
   tr("Shared Reels and social-media links are reviewed as URL text only; the hosted video content is not fetched or analyzed.","روابط Reels والروابط الاجتماعية تُراجع كنص رابط فقط؛ لا يتم جلب محتوى الفيديو المستضاف أو تحليله.")
  ]),
  tr("SHA-256 identifies the exact inspected file bytes; it does not prove authorship or authenticity.","تحدد بصمة SHA-256 بايتات الملف الذي تم فحصه؛ ولا تثبت المؤلف أو الأصالة."),
  tr("VIRIFIXO is independent and is not affiliated with or endorsed by Google or YouTube.","VIRIFIXO مشروع مستقل وغير تابع لـ Google أو YouTube ولا يحظى بتأييدهما.")
 ]);
}
function go(id){screens.forEach(s=>s.hidden=s.id!==id);document.querySelectorAll("nav [data-go]").forEach(b=>b.setAttribute("aria-current",b.dataset.go===id?"page":"false"));if(id==="report")renderReport();window.scrollTo(0,0)}
document.getElementById("refreshReport").addEventListener("click",renderReport);
document.getElementById("settingsShortcut").addEventListener("click",()=>go("settings"));
document.getElementById("clearReportSnapshot").addEventListener("click",()=>{
 reportData.youtube=null;reportData.youtubeError=null;reportData.meta=null;reportData.media=null;reportData.mediaKind=null;reportData.safeLink=null;reportData.qr=null;reportData.qrImage=null;
 lastYoutubeResult=null;renderReport();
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
 completeReport(checkedAt);
 reportData.youtube={type:data.type,title:data.title||data.channelTitle,channelTitle:data.channelTitle,channelId:data.channelId,videoId:data.videoId,videoUrl:data.videoId?"https://www.youtube.com/watch?v="+encodeURIComponent(data.videoId):"",description:data.description||"",checkedAt,statistics:data.statistics||{},source:data.source,note:data.note};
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
document.getElementById("youtubeUrl").addEventListener("input",()=>{clearReportExcept(null);lastYoutubeResult=null;cancelYoutubeRequest();refreshYoutubePlayerAvailability();resetYoutubePlayer();renderReport();});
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
 cancelYoutubeRequest();resetYoutubePlayer();clearReportExcept(null);renderReport();
 const type=document.getElementById("youtubeType").value,url=document.getElementById("youtubeUrl");
 url.placeholder=type==="video"?"https://www.youtube.com/watch?v=VIDEO_ID":"https://www.youtube.com/@channel";
 document.getElementById("youtubeResults").textContent="Verification results will appear here.";
 refreshYoutubePlayerAvailability();
});
document.getElementById("verifyYoutube").addEventListener("click",async()=>{
 const raw=document.getElementById("youtubeUrl").value.trim(),type=document.getElementById("youtubeType").value;
 clearReportExcept("youtube");beginReport();reportData.youtubeError=null;
 const status=document.getElementById("youtubeStatus"),button=document.getElementById("verifyYoutube");
 cancelYoutubeRequest();lastYoutubeResult=null;reportData.youtube=null;reportData.youtubeError=null;lastVerifiedType=null;verifiedYoutubeVideoId=null;lastPreplayReport=null;const reportBox=document.getElementById("preplaySafetyReport");reportBox.replaceChildren();reportBox.hidden=true;document.getElementById("createCheckReport").hidden=true;document.getElementById("checkReportActions").hidden=true;document.getElementById("checkReportText").value="";refreshYoutubePlayerAvailability();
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
  if(requestId===youtubeRequestId){const message=e.name==="AbortError"?tr("The request timed out. The server may be waking up; please try again.","انتهت مهلة الطلب. قد يكون الخادم قيد التشغيل؛ حاول مرة أخرى."): (e.message||tr("Could not connect to the VIRIFIXO server.","تعذر الاتصال بخادم VIRIFIXO."));status.textContent=message;const checkedAt=new Date().toISOString();if(!reportData.meta)beginReport();completeReport(checkedAt);reportData.youtubeError={type,urlType:type,message,checkedAt};renderReport();go("report");}
 }finally{
  clearTimeout(timer);if(requestId===youtubeRequestId){activeYoutubeRequest=null;button.disabled=false;button.textContent=tr("Check with VIRIFIXO","الفحص عبر VIRIFIXO");}
 }
});
function localizeEvidenceLine(value){
 const line=String(value??"");
 if(lang!=="ar")return line;
 if(line.includes(" | ")){const bilingual=line.split(" | ");if(bilingual.length>1)return bilingual.slice(1).join(" | ");}
 const verdicts={NO_OBVIOUS_FLAGS:"لا توجد مؤشرات واضحة",REVIEW:"يتطلب المراجعة",CAUTION:"تحذير",SENSITIVE:"محتوى حساس",HIGH_RISK:"خطورة مرتفعة",BLOCK:"حظر",INVALID:"غير صالح",REJECTED:"مرفوض",NOT_CONNECTED:"غير متصل"};
 const rules=[
  [/^VIRIFIXO — UNIFIED EVIDENCE REPORT$/,"VIRIFIXO — تقرير الأدلة الموحد"],
  [/^Overall:$/,"النتيجة العامة:"],[/^Next action:$/,"الإجراء التالي:"],[/^CORE RESULTS$/,"النتائج الأساسية"],[/^DETAILED EVIDENCE$/,"الأدلة التفصيلية"],
  [/^Report ID:$/,"معرّف التقرير:"],[/^Scan started at: /,"بدأ الفحص في: "],[/^Scan completed at: /,"اكتمل الفحص في: "],[/^Report created at: /,"أُنشئ التقرير في: "],
  [/^PDF export started at: /,"بدأ تصدير PDF في: "],[/^PDF export completed at: /,"اكتمل تصدير PDF في: "],
  [/^YOUTUBE$/,"يوتيوب"],[/^LOCAL MEDIA$/,"الوسائط المحلية"],[/^SAFELINK$/,"فحص الرابط"],[/^QR SHIELD$/,"درع QR"],[/^QR IMAGE$/,"صورة QR"],
  [/^Status: PUBLIC METADATA RETRIEVED$/,"الحالة: تم استرجاع البيانات العامة"],[/^Status: ERROR$/,"الحالة: خطأ"],[/^Type: /,"النوع: "],[/^Title: /,"العنوان: "],
  [/^Channel \/ page name: /,"اسم القناة أو الصفحة: "],[/^Channel ID: /,"معرّف القناة: "],[/^Source: /,"المصدر: "],[/^Checked at: /,"وقت الفحص: "],
  [/^Video URL: /,"رابط الفيديو: "],[/^Published: /,"تاريخ النشر: "],[/^Views: /,"المشاهدات: "],[/^Likes: /,"الإعجابات: "],[/^Comments: /,"التعليقات: "],
  [/^Subscribers: /,"عدد المشتركين: "],[/^Video count: /,"عدد الفيديوهات: "],[/^Total views: /,"إجمالي المشاهدات: "],[/^Channel created: /,"تاريخ إنشاء القناة: "],
  [/^Description: /,"الوصف: "],[/^Error: /,"الخطأ: "],[/^NOT PERFORMED \/ NOT TESTED$/,"فحوص لم تُنفذ أو لم تُختبر"],
  [/^Result: /,"النتيجة: "],[/^SHA-256: /,"بصمة SHA-256: "],[/^Hash scope: /,"نطاق البصمة: "],[/^EXIF observations/,"ملاحظات EXIF"],
  [/^Result: Local file metadata review completed; image content was not analyzed\.$/,"النتيجة: اكتملت مراجعة البيانات الوصفية للملف محلياً؛ ولم يتم تحليل محتوى الصورة."],
  [/^Result: Local video preview completed\.$/,"النتيجة: اكتملت معاينة الفيديو محلياً."],[/^Result: Unsupported file type\.$/,"النتيجة: نوع الملف غير مدعوم."],[/^Result: Analysis incomplete — /,"النتيجة: التحليل غير مكتمل — "],
  [/^Hash scope: exact selected file bytes\.$/,"نطاق البصمة: بايتات الملف المحدد بدقة."],[/^Malware scan: NOT PERFORMED\.$/,"فحص البرمجيات الضارة: لم يُنفذ."],
  [/^AI-generation \/ manipulation analysis: NOT TESTED\.$/,"تحليل التوليد أو التلاعب بالذكاء الاصطناعي: لم يُختبر."],[/^Authenticity: NOT ESTABLISHED\.$/,"الأصالة: لم يتم إثباتها."],
  [/^Audio analysis: NOT PERFORMED\.$/,"تحليل الصوت: لم يُنفذ."],[/^Video frame samples: /,"عينات إطارات الفيديو: "],
  [/^Hash scope: exact selected image bytes\\.$/,"نطاق البصمة: بايتات صورة QR المحددة بدقة."],
  [/^Decoded QR codes: /,"عدد رموز QR التي تم فكها: "],[/^Selected code must be reviewed in QR Shield before a content verdict\\.$/,"يجب فحص الرمز المحدد في درع QR قبل إصدار نتيجة عن محتواه."],
  [/^Image bytes and decoded values were not uploaded\\.$/,"لم يتم رفع بايتات الصورة أو القيم التي تم فكها."],
  [/^No QR codes found in the selected image\\.$/,"لم يتم العثور على رموز QR في الصورة المحددة."],
  [/^Image scan unavailable or failed: /,"فحص الصورة غير متاح أو فشل: "],[/^Local image decoder unavailable\\.$/,"قارئ الصور المحلي غير متاح."],
  [/^Local image decoding failed\\.$/,"فشل فك الصورة محلياً."],[/^Image rejected: /,"تم رفض الصورة: "],
  [/^External reputation: NOT CONNECTED — no external provider request was made\\.$/,"السمعة الخارجية: غير متصلة — لم يتم إرسال طلب إلى أي مزود خارجي."],
  [/^Privacy: decoded content is not uploaded or automatically opened\\.$/,"الخصوصية: لا يتم رفع المحتوى المفكوك أو فتحه تلقائياً."],
    [/^EXIF date\/time/,"تاريخ ووقت EXIF"],[/^Malware scan: /,"فحص البرمجيات الضارة: "],[/^AI-generation \/ manipulation analysis: /,"تحليل التوليد أو التلاعب بالذكاء الاصطناعي: "],
  [/^Audio analysis: /,"تحليل الصوت: "],[/^Authenticity: /,"الأصالة: "],[/^Video frame samples: /,"عينات إطارات الفيديو: "],
  [/^Indicator score \(not probability\): /,"درجة المؤشرات (ليست احتمالاً): "],[/^Host: /,"النطاق: "],[/^Summary: /,"الملخص: "],[/^Limit: /,"حدود الفحص: "],
  [/^Extracted URL domain: /,"نطاق الرابط المستخرج: "],[/^SafeLink local verdict: /,"تقييم SafeLink المحلي: "],[/^SafeLink local status: /,"حالة SafeLink المحلية: "],
  [/^Combined QR\/SafeLink verdict: /,"التقييم المشترك لـ QR وSafeLink: "],[/^SafeLink local indicator score \(not probability\): /,"درجة مؤشرات SafeLink المحلية (ليست احتمالاً): "],
  [/^SafeLink indicator: /,"مؤشر SafeLink: "],[/^SafeLink limitation: /,"حدود SafeLink: "],[/^External reputation: /,"السمعة الخارجية: "],[/^Privacy: /,"الخصوصية: "],
  [/^The URL uses HTTP rather than HTTPS\.$/,"يستخدم الرابط HTTP بدلاً من HTTPS."],
  [/^The domain contains an internationalized \(punycode\) label; inspect its spelling carefully\.$/,"يحتوي النطاق على تسمية دولية (punycode)؛ تحقق من تهجئته بعناية."],
  [/^The URL uses a known shortening service; its destination was not expanded or contacted\.$/,"يستخدم الرابط خدمة اختصار معروفة؛ لم يتم توسيع وجهته أو الاتصال بها."],
  [/^The URL contains account, sign-in, payment, or verification wording often used in phishing lures\.$/,"يحتوي الرابط على كلمات تتعلق بالحساب أو تسجيل الدخول أو الدفع أو التحقق، وقد تُستخدم في رسائل التصيد."],
  [/^The URL uses an IP address instead of a recognizable domain name\.$/,"يستخدم الرابط عنوان IP بدلاً من اسم نطاق معروف."],
  [/^The URL uses a non-default web port for its protocol\.$/,"يستخدم الرابط منفذاً غير افتراضي لبروتوكوله."],
  [/^The domain has an unusually large number of subdomain labels\.$/,"يحتوي النطاق على عدد غير معتاد من النطاقات الفرعية."],
  [/^A redirect-style parameter contains a different web destination; nested destinations were inspected as URL text only and no redirect was followed\.$/,"تتضمن إحدى معلمات إعادة التوجيه وجهة ويب مختلفة؛ تمت مراجعة الوجهات المتداخلة كنص فقط ولم تتم متابعة إعادة التوجيه."],
  [/^A nested redirect parameter points to a local, private, or special-purpose host\. Do not open this URL\.$/,"تشير معلمة إعادة توجيه متداخلة إلى مضيف محلي أو خاص أو مخصص؛ لا تفتح هذا الرابط."],
  [/^No obvious indicators were found by this limited URL-text check\.$/,"لم تظهر مؤشرات واضحة في فحص نص الرابط المحدود."],
  [/^One or more URL indicators need review\. This is not a determination that the site is malicious\.$/,"توجد مؤشرات في الرابط تستدعي المراجعة؛ وهذا لا يثبت أن الموقع ضار."],
  [/^Analysis was performed locally on this device; the URL was not sent to a server\.$/,"تم التحليل محلياً على هذا الجهاز؛ ولم يُرسل الرابط إلى خادم."],
  [/^No DNS, reputation, malware, certificate, page-content, or antivirus check was performed\.$/,"لم يتم فحص DNS أو السمعة أو البرمجيات الضارة أو الشهادة أو محتوى الصفحة أو مضاد الفيروسات."],
  [/^Redirects were not followed and shortened URLs were not expanded\.$/,"لم تتم متابعة عمليات إعادة التوجيه ولم يتم توسيع الروابط المختصرة."],
  [/^A low indicator score does not prove a link is safe; a high score does not prove fraud\.$/,"انخفاض درجة المؤشرات لا يثبت أمان الرابط، وارتفاعها لا يثبت الاحتيال."],
  [/^VIRIFIXO is independent and is not affiliated with or endorsed by Google or YouTube\.$/,"VIRIFIXO منتج مستقل وغير تابع لـ Google أو YouTube ولا يحظى بتأييدهما."],
  [/^SHA-256 identifies exact file bytes only; it does not prove authorship or authenticity\.$/,"تحدد بصمة SHA-256 بايتات الملف فقط؛ ولا تثبت هوية المؤلف أو الأصالة."]
 ];
 const typeMatch=line.match(/^Type: (.*)$/);
 if(typeMatch){const types={WEB_URL:"رابط ويب",WIFI_CONFIGURATION:"إعدادات اتصال Wi-Fi",CONTACT_CARD:"بطاقة جهة اتصال",UNKNOWN_TEXT:"نص غير معروف",EMPTY:"فارغ",OVERSIZED:"يتجاوز الحد",INVALID:"غير صالح",REJECTED:"مرفوض"};return "النوع: "+(types[typeMatch[1]]||typeMatch[1]);}
  const verdictMatch=line.match(/^(Verdict: |SafeLink local verdict: |Combined QR\/SafeLink verdict: )(.*)$/);
 if(verdictMatch)return (verdictMatch[1].startsWith("Verdict")?"التقييم: ":verdictMatch[1].startsWith("SafeLink")?"تقييم SafeLink المحلي: ":"التقييم المشترك لـ QR وSafeLink: ")+(verdicts[verdictMatch[2]]||verdictMatch[2]);
 for(const [pattern,arabic] of rules){if(pattern.test(line))return line.replace(pattern,arabic);}
 return line;
}
function buildCheckReportText(){
 const hasData=[reportData.youtube,reportData.youtubeError,reportData.media,reportData.safeLink,reportData.qr,reportData.qrImage].some(Boolean);
 if(!hasData)return null;
 const meta=reportData.meta||beginReport(),summary=document.getElementById("reportSummary");
 const overall=summary.querySelector("strong")?.textContent.trim()||tr("NOT AVAILABLE","غير متاح");
 const nextAction=summary.querySelector("p")?.textContent.trim()||tr("NOT AVAILABLE","غير متاح");
 const coreResults=Array.from(document.querySelectorAll("#safetyStatusCards .safety-status-card")).flatMap(card=>{
  const label=card.querySelector("strong")?.textContent.trim()||tr("CATEGORY","الفئة");
  const state=card.querySelector(".safety-status-value")?.textContent.trim()||tr("NOT CHECKED","لم يتم الفحص");
  const detail=card.dataset.detail||"";
  return [label+": "+state,...(detail?[detail]:[])];
 });
 const lines=[
  tr("VIRIFIXO — UNIFIED EVIDENCE REPORT","VIRIFIXO — تقرير الأدلة الموحد"),
  tr("Overall:","النتيجة العامة:"),overall,
  tr("Next action:","الإجراء التالي:"),nextAction,"",
  tr("CORE RESULTS","النتائج الأساسية"),...coreResults,"",
  tr("DETAILED EVIDENCE","الأدلة التفصيلية"),
  tr("Report ID:","معرّف التقرير: ")+meta.id,
  tr("Scan started at: ","بدأ الفحص في: ")+formatReportTimestamp(meta.scanStartedAt),
  tr("Scan completed at: ","اكتمل الفحص في: ")+formatReportTimestamp(meta.scanCompletedAt),
  tr("Report created at: ","أُنشئ التقرير في: ")+formatReportTimestamp(meta.reportCreatedAt),
  ...(meta.pdfExportStartedAt?[tr("PDF export started at: ","بدأ تصدير PDF في: ")+formatReportTimestamp(meta.pdfExportStartedAt)]:[]),
  ...(meta.pdfExportCompletedAt?[tr("PDF export completed at: ","اكتمل تصدير PDF في: ")+formatReportTimestamp(meta.pdfExportCompletedAt)]:[])
 ];
 if(reportData.youtube||reportData.youtubeError)lines.push("",tr("YOUTUBE","يوتيوب"));
 if(reportData.youtube){
  const y=reportData.youtube,s=y.statistics||{};
  lines.push(tr("Status: PUBLIC METADATA RETRIEVED","الحالة: تم استرجاع البيانات العامة"),tr("Type: ","النوع: ")+(y.type||"NOT AVAILABLE"),
   tr("Title: ","العنوان: ")+(y.title||tr("NOT RETURNED","لم يتم الإرجاع")),
   tr("Channel / page name: ","اسم القناة أو الصفحة: ")+(y.channelTitle||tr("NOT RETURNED","لم يتم الإرجاع")),
   tr("Source: ","المصدر: ")+(y.source||"YouTube Data API v3"),
   tr("Checked at: ","وقت الفحص: ")+(y.checkedAt||tr("NOT RECORDED","غير مسجل")),tr("AI / deepfake analysis: NOT PERFORMED","تحليل الذكاء الاصطناعي / التزييف العميق: لم يُنفذ"),tr("AI-generated content, deepfakes, compositing, and visual edits were not assessed.","لم يتم تقييم المحتوى المولد بالذكاء الاصطناعي أو التزييف العميق أو تركيب المشاهد أو التعديلات البصرية."));
  if(y.type==="video")lines.push(tr("Video URL: ","رابط الفيديو: ")+(y.videoUrl||tr("NOT AVAILABLE","غير متاح")),
   tr("Published: ","تاريخ النشر: ")+(s.publishDate||tr("NOT RETURNED","لم يتم الإرجاع")));

  if(y.description){
   const descriptionLinks=window.VIRIFIXOYouTubeDescriptionLinks?.analyze(y.description)||[];
   lines.push(tr("Description links: ","روابط وصف الفيديو: ")+(descriptionLinks.length?descriptionLinks.length:tr("NONE FOUND","لم يتم العثور على روابط")));
   for(const item of descriptionLinks){
    lines.push(tr("Link host: ","نطاق الرابط: ")+item.host,
     tr("Local URL indicators: ","مؤشرات الرابط المحلية: ")+item.verdict,
     ...item.flags.map(flag=>tr("Indicator: ","مؤشر: ")+flag.code+" — "+flag.detail));
   }
   if(descriptionLinks.length)lines.push(tr("Description-link scope: URL text only; no DNS, reputation, redirect, page-content, or antivirus check was performed.","نطاق فحص روابط الوصف: نص الرابط فقط؛ لم يتم فحص DNS أو السمعة أو التحويل أو محتوى الصفحة أو مضاد الفيروسات."));
  }
 }else if(reportData.youtubeError)lines.push(tr("Status: ERROR","الحالة: خطأ"),tr("Error: ","الخطأ: ")+reportData.youtubeError.message,tr("Checked at: ","وقت الفحص: ")+reportData.youtubeError.checkedAt);
 if(reportData.media)lines.push("",tr("LOCAL MEDIA","الوسائط المحلية"),...(Array.isArray(reportData.media)?reportData.media:[String(reportData.media)]).map(localizeEvidenceLine));
 if(reportData.safeLink)lines.push("",tr("SAFELINK","فحص الرابط"),...(Array.isArray(reportData.safeLink)?reportData.safeLink:[String(reportData.safeLink)]).map(localizeEvidenceLine));
 if(reportData.qr)lines.push("",tr("QR SHIELD","درع QR"),...(Array.isArray(reportData.qr)?reportData.qr:[String(reportData.qr)]).map(localizeEvidenceLine));
 if(reportData.qrImage)lines.push("",tr("QR IMAGE","صورة QR"),...(Array.isArray(reportData.qrImage)?reportData.qrImage:[String(reportData.qrImage)]).map(localizeEvidenceLine));
 const localImageOnly=!!reportData.media&&reportData.mediaKind==="image"&&!reportData.youtube&&!reportData.youtubeError&&!reportData.safeLink&&!reportData.qr&&!reportData.qrImage;
 const localVideoOnly=!!reportData.media&&reportData.mediaKind==="video"&&!reportData.youtube&&!reportData.youtubeError&&!reportData.safeLink&&!reportData.qr&&!reportData.qrImage;
 const youtubeOnly=!!(reportData.youtube||reportData.youtubeError)&&!reportData.media&&!reportData.safeLink&&!reportData.qr&&!reportData.qrImage;
 const qrWebPayload=Array.isArray(reportData.qr)&&reportData.qr.some(line=>/^Type:\s*WEB_URL$/i.test(String(line)));
 const urlOnly=!!reportData.safeLink||qrWebPayload;
 const qrPayloadOnly=!!reportData.qr&&!qrWebPayload&&!reportData.youtube&&!reportData.youtubeError&&!reportData.media&&!reportData.safeLink&&!reportData.qrImage;
 const qrImageOnly=!!reportData.qrImage&&!reportData.youtube&&!reportData.youtubeError&&!reportData.media&&!reportData.safeLink&&!reportData.qr;
 const notPerformed=localImageOnly
  ?[tr("Virus / malware scan: NOT PERFORMED","فحص الفيروسات والبرمجيات الضارة: لم يُنفذ"),aiScreeningSummary,tr("Composite image / visual manipulation analysis: NOT FULLY ANALYZED; Detectra is a single-image AI screening model","تحليل الصور المركبة أو التلاعب البصري: لم يُحلل بالكامل؛ Detectra نموذج فحص AI للصورة الثابتة فقط"),tr("Image authenticity and original authorship: NOT ESTABLISHED","أصالة الصورة وهوية منشئها الأصلي: لم يتم إثباتهما")]
  :localVideoOnly
   ?[tr("Virus / malware scan: NOT PERFORMED","فحص الفيروسات والبرمجيات الضارة: لم يُنفذ"),tr("Audio / synthetic speech analysis: NOT PERFORMED","تحليل الصوت أو الكلام الاصطناعي: لم يُنفذ"),tr("AI-generated video / visual manipulation detection: NOT ANALYZED","كشف الفيديو المولد بالذكاء الاصطناعي أو التلاعب البصري: لم يتم التحليل"),tr("Video authenticity and original authorship: NOT ESTABLISHED","أصالة الفيديو وهوية منشئه الأصلي: لم يتم إثباتهما")]
   :youtubeOnly
    ?!reportData.youtube
     ?[tr("The YouTube request failed; no publisher metadata or security conclusion is available.","فشل طلب YouTube؛ لا تتوفر بيانات ناشر أو نتيجة أمنية.")]
     :reportData.youtube?.type==="channel"
     ?[tr("Channel ownership and account security: NOT VERIFIED","ملكية القناة وأمان الحساب: لم يتم التحقق"),tr("No video, image, audio, or malware analysis was performed.","لم يتم تحليل أي فيديو أو صورة أو صوت أو إجراء فحص للبرمجيات الضارة.")]
     :[tr("Video and audio streams were not scanned for malware.","لم يتم فحص مساري الفيديو والصوت بحثاً عن برمجيات ضارة."),tr("AI-generation, deepfake, compositing, and visual manipulation detection: NOT PERFORMED.","كشف التوليد بالذكاء الاصطناعي والتزييف العميق وتركيب المشاهد والتلاعب البصري: لم يُنفذ."),tr("Linked destination reputation and page content: NOT CHECKED.","سمعة الوجهات المرتبطة ومحتوى صفحاتها: لم يتم فحصهما."),tr("Device and account intrusion monitoring: NOT PERFORMED.","مراقبة اختراق الجهاز أو الحساب: لم تُنفذ."),tr("Original creator and video authenticity: NOT VERIFIED.","صانع المحتوى الأصلي وأصالة الفيديو: لم يتم التحقق.")]
    :urlOnly
     ?[tr("Only local URL-text indicators were reviewed; no DNS, reputation, redirect, certificate, page-content, or malware scan was performed.","تمت مراجعة مؤشرات نص الرابط محلياً فقط؛ ولم يتم فحص DNS أو السمعة أو إعادة التوجيه أو الشهادة أو محتوى الصفحة أو البرمجيات الضارة."),tr("Device and account intrusion monitoring: NOT PERFORMED.","مراقبة اختراق الجهاز أو الحساب: لم تُنفذ."),tr("AI-media and deepfake analysis is not applicable to URL text alone.","تحليل الوسائط والتزييف العميق لا ينطبق على نص الرابط وحده.")]
     :qrPayloadOnly
      ?[tr("The QR payload was decoded locally; its type and indicators are shown above.","تم فك محتوى QR محلياً؛ ويظهر نوعه ومؤشراته أعلاه."),tr("No antivirus or malware engine scanned the QR payload or any destination.","لم يفحص أي محرك مضاد للفيروسات محتوى QR أو أي وجهة."),tr("Device and account intrusion monitoring was not performed.","لم يتم فحص اختراق الجهاز أو الحساب.")]
     :qrImageOnly
      ?[tr("The QR image was decoded locally; destination checking is shown separately when SafeLink was run.","تم فك صورة QR محلياً؛ ويُعرض فحص الوجهة بشكل مستقل عند تشغيل SafeLink."),tr("No antivirus or malware engine scanned the QR image or its destination.","لم يفحص أي محرك مضاد للفيروسات صورة QR أو وجهتها.")]
      :[tr("Antivirus / malware scanning: NOT PERFORMED.","فحص مضاد الفيروسات والبرمجيات الضارة: لم يُنفذ."),tr("AI-media detection: NOT VERIFIED.","كشف محتوى الذكاء الاصطناعي: لم يتم التحقق."),tr("Device/account intrusion monitoring: NOT PERFORMED.","مراقبة اختراق الجهاز أو الحساب: لم تُنفذ.")];
 lines.push("",tr("NOT PERFORMED / NOT TESTED","فحوص لم تُنفذ أو لم تُختبر"),...notPerformed);
 if(urlOnly)lines.push("",tr("Only the submitted URL text was reviewed; hosted social video content was not fetched or analyzed.","تمت مراجعة نص الرابط المرسل فقط؛ ولم يتم جلب أو تحليل محتوى الفيديو المستضاف على المنصات الاجتماعية."));
 if(reportData.media)lines.push(tr("SHA-256 identifies exact file bytes only; it does not prove authorship or authenticity.","تحدد بصمة SHA-256 بايتات الملف فقط؛ ولا تثبت هوية المؤلف أو الأصالة."));
 lines.push(tr("VIRIFIXO is independent and is not affiliated with or endorsed by Google or YouTube.","VIRIFIXO منتج مستقل وغير تابع لـ Google أو YouTube ولا يحظى بتأييدهما."));
 return lines.join("\n");
}
document.getElementById("createCheckReport").addEventListener("click",()=>{
 const report=buildCheckReportText();
 if(!report){document.getElementById("checkReportStatus").textContent=tr("Run a fresh video check before creating a report.","أجرِ فحص فيديو جديداً قبل إنشاء التقرير.");return;}
 document.getElementById("checkReportText").value=report;
 document.getElementById("checkReportActions").hidden=false;
 document.getElementById("checkReportStatus").textContent=tr("Report created locally. Review it, then choose Share, Copy or Save.","تم إنشاء التقرير محلياً. راجعه ثم اختر المشاركة أو النسخ أو الحفظ.");
});
document.getElementById("shareCheckReport").addEventListener("click",async()=>{
 const text=document.getElementById("checkReportText").value,status=document.getElementById("checkReportStatus");
 if(!text)return;
 try{
  if(window.VIRIFIXOAndroid&&typeof window.VIRIFIXOAndroid.shareText==="function"){
   window.VIRIFIXOAndroid.shareText("VIRIFIXO Media Check Report",text);
   status.textContent=tr("Android share menu opened. Select a destination to share the report.","تم فتح قائمة المشاركة في Android. اختر جهة لإرسال التقرير.");
   return;
  }
  if(typeof navigator.share==="function"){await navigator.share({title:"VIRIFIXO Media Check Report",text});status.textContent=tr("Share sheet opened. Nothing was sent unless you selected a destination.","تم فتح قائمة المشاركة. لم يتم إرسال شيء إلا بعد اختيار جهة المشاركة.");return;}
  status.textContent=tr("Sharing is unavailable on this device. Use Copy or Save.","المشاركة غير متاحة على هذا الجهاز. استخدم النسخ أو الحفظ.");
 }catch(error){status.textContent=tr("Sharing failed: ","تعذرت المشاركة: ")+(error.message||"");}
});
document.getElementById("copyCheckReport").addEventListener("click",async()=>{
 const text=document.getElementById("checkReportText").value;if(!text)return;
 try{await navigator.clipboard.writeText(text);document.getElementById("checkReportStatus").textContent=tr("Report copied to clipboard.","تم نسخ التقرير.");}
 catch{const area=document.getElementById("checkReportText");area.focus();area.select();document.getElementById("checkReportStatus").textContent=tr("Automatic copy is unavailable. The report is selected; use your device's Copy command.","النسخ التلقائي غير متاح. تم تحديد التقرير؛ استخدم أمر النسخ في جهازك.");}
});
document.getElementById("saveCheckReport").addEventListener("click",()=>{
 const text=document.getElementById("checkReportText").value;if(!text)return;
 const status=document.getElementById("checkReportStatus");
 try{
  if(window.VIRIFIXOAndroid&&typeof window.VIRIFIXOAndroid.saveText==="function"){
   window.VIRIFIXOAndroid.saveText("VIRIFIXO Media Check Report","VIRIFIXO-check-report-"+(verifiedYoutubeVideoId||"video")+".txt",text);
   status.textContent=tr("Choose a folder and confirm Save. The file is not created until you confirm.","اختر مجلداً واضغط حفظ. لن يُنشأ الملف إلا بعد تأكيدك.");
   return;
  }
  const blob=new Blob([text],{type:"text/plain;charset=utf-8"}),url=URL.createObjectURL(blob),link=document.createElement("a");
  link.href=url;link.download="VIRIFIXO-check-report-"+(verifiedYoutubeVideoId||"video")+".txt";link.hidden=true;document.body.appendChild(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);
  status.textContent=tr("A browser download was requested. Check its Downloads list.","أرسل المتصفح طلب تنزيل. راجع قائمة التنزيلات.");
 }catch(error){status.textContent=tr("Save failed: ","فشل الحفظ: ")+(error.message||"");}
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
 clearReportExcept(null);selectedMediaFile=mediaPicker.files?.[0]||null;reportData.media=null;reportData.mediaKind=null;renderReport();
 const preview=document.getElementById("mediaPreview"),exif=document.getElementById("exifInfo"),frames=document.getElementById("videoFrames");
 preview.replaceChildren();exif.hidden=true;exif.textContent="";frames.hidden=true;document.getElementById("frameGrid").replaceChildren();
 if(objectUrl){URL.revokeObjectURL(objectUrl);objectUrl=null;}
 analyzeButton.disabled=!selectedMediaFile;
 if(!selectedMediaFile){mediaInfo.textContent="No file selected.";return;}
 mediaInfo.textContent="Selected: "+selectedMediaFile.name+" | Type: "+(selectedMediaFile.type||"unknown")+" | Size: "+(selectedMediaFile.size/1048576).toFixed(2)+" MB. Press Analyze to begin.";
});
analyzeButton.addEventListener("click",async()=>{
 const file=selectedMediaFile;if(!file)return;
 clearReportExcept("media");beginReport();reportData.media=null;reportData.c2pa=null;reportData.aiImage=null;reportData.aiVideo=null;reportData.mediaKind=file.type.startsWith("image/")?"image":file.type.startsWith("video/")?"video":"unsupported";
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
  let c2paEvidence=["C2PA provenance: NOT PERFORMED."];
  if(file.type.startsWith("image/")&&["image/jpeg","image/png"].includes(file.type)){
   mediaInfo.textContent=tr("Loading the C2PA verifier if needed and checking the embedded record locally; the image is not uploaded.","جارٍ تحميل محرك C2PA عند الحاجة وفحص السجل المضمن محلياً؛ لن يتم رفع الصورة.");
   const c2paEngine=window.VIRIFIXOC2PA;
   reportData.c2pa=c2paEngine?await c2paEngine.inspect(file):{status:"ENGINE_NOT_LOADED",performed:false};
   const c=reportData.c2pa;
   c2paEvidence=["C2PA engine: @contentauth/c2pa-web 0.17.5","C2PA status: "+(c.status||"UNKNOWN"),"C2PA scope: local embedded JPEG/PNG manifest only; no file upload; remote manifests and trust lookups disabled."];
   if(c.manifestFound){
    c2paEvidence.push("C2PA validation state: "+c.status,"C2PA claim generator: "+(c.claimGenerator||"NOT PROVIDED"),"C2PA signature issuer: "+(c.signature?.issuer||"NOT PROVIDED"),"C2PA signature time: "+(c.signature?.time||"NOT PROVIDED"),"C2PA AI source declaration: "+(c.aiDeclared?"TRAINED_ALGORITHMIC_MEDIA DECLARED":"NO AI SOURCE DECLARATION FOUND — THIS DOES NOT PROVE HUMAN ORIGIN"),"C2PA digital source types: "+(c.digitalSourceTypes||[]).join(", "),"C2PA actions: "+(c.actions||[]).map(a=>a.action).filter(Boolean).join(", "),"C2PA ingredients: "+(c.ingredients||[]).map(i=>i.title).filter(Boolean).join(", "));
    for(const item of c.validationStatus||[])c2paEvidence.push("C2PA validation: "+item.code+" — "+(item.success===false?"FAILED":item.success===true?"PASSED":"STATUS UNKNOWN")+(item.explanation?" — "+item.explanation:""));
   }else c2paEvidence.push("C2PA note: "+(c.status==="NO_EMBEDDED_CREDENTIALS"?"No embedded C2PA manifest was found; this does not prove the file is original.":c.error||"No C2PA manifest could be verified."));
   }else if(file.type.startsWith("video/")){
    reportData.c2pa={status:"VIDEO_NOT_SUPPORTED_IN_THIS_BUILD",performed:false};
    c2paEvidence=["C2PA provenance: NOT PERFORMED — video C2PA parsing is not included in this build."];
   }else{
    reportData.c2pa={status:"UNSUPPORTED_FORMAT",performed:false};
    c2paEvidence=["C2PA provenance: NOT PERFORMED — only JPEG and PNG are supported in this build."];
   }
   let aiEvidence=["AI image screening: NOT PERFORMED."];
  if(file.type.startsWith("image/")&&["image/jpeg","image/png"].includes(file.type)){
   try{
    const detectra=await window.VIRIFIXODetectraReady;
    reportData.aiImage=await detectra.inspect(file,{
     confirmDownload:()=>window.confirm(tr("VIRIFIXO needs a one-time download of an approximately 43.7 MB open-source AI image model plus its runtime. Your image stays on this device and is not uploaded. Continue?","يحتاج VIRIFIXO إلى تنزيل لمرة واحدة لنموذج مفتوح المصدر بحجم يقارب 43.7 ميجابايت بالإضافة إلى بيئة التشغيل. ستبقى صورتك على هذا الجهاز ولن يتم رفعها. هل تريد المتابعة؟")),
     onProgress:progress=>{
      if(progress.phase==="download"){
       const percent=progress.total?Math.min(100,Math.round(progress.loaded/progress.total*100)):0;
       mediaInfo.textContent=tr("Downloading AI screening model: ","جارٍ تنزيل نموذج فحص AI: ")+percent+"%";
      }else if(progress.phase==="cache"){
       mediaInfo.textContent=tr("Using the locally cached AI screening model...","جارٍ استخدام نموذج فحص AI المخزن محلياً...");
      }else if(progress.phase==="verify"){
       mediaInfo.textContent=tr("Verifying AI model SHA-256...","جارٍ التحقق من بصمة SHA-256 لنموذج AI...");
      }else if(progress.phase==="initialize"){
       mediaInfo.textContent=tr("Initializing on-device AI image screening...","جارٍ تهيئة فحص الصورة بالذكاء الاصطناعي على الجهاز...");
      }else if(progress.phase==="preprocess"){
       mediaInfo.textContent=tr("Preparing the image locally for AI screening...","جارٍ تجهيز الصورة محلياً لفحص AI...");
      }
     }
    });
   }catch(error){
    reportData.aiImage={status:"ENGINE_UNAVAILABLE",performed:false,error:String(error?.message||"Detectra runtime unavailable").slice(0,240)};
   }
   const ai=reportData.aiImage||{status:"ENGINE_UNAVAILABLE",performed:false};
   aiEvidence=["AI image screening status: "+ai.status,"AI screening engine: Detectra v3 (TensorFold/detectra-v1)","AI model SHA-256 verified: "+(ai.modelSha256Verified?"YES":ai.performed?"NO":"NOT RUN"),"AI screening probability: "+(Number.isFinite(ai.probability)?(ai.probability*100).toFixed(1)+"%":"NOT AVAILABLE"),"AI decision bands: <=0.35 NO_STRONG_AI_SIGNAL; 0.35-0.65 INCONCLUSIVE; >=0.65 AI_LIKELY_MODEL_SIGNAL","AI inference: on-device WASM; image upload: NO","AI screening limitation: single still-image model; not video/audio and not proof of authenticity."];
   if(ai.error)aiEvidence.push("AI screening error: "+ai.error);
   }else if(file.type.startsWith("video/")){
    reportData.aiImage=null;
    try{
     const detectra=await window.VIRIFIXODetectraReady;
     reportData.aiVideo=await detectra.inspectVideo(file,{
      sampleCount:8,
      confirmDownload:()=>window.confirm(tr("VIRIFIXO needs a one-time download of an approximately 43.7 MB open-source AI image model plus its runtime. The video stays on this device and is not uploaded. Continue?","يحتاج VIRIFIXO إلى تنزيل لمرة واحدة لنموذج صور مفتوح المصدر بحجم يقارب 43.7 ميجابايت بالإضافة إلى بيئة التشغيل. سيبقى الفيديو على هذا الجهاز ولن يتم رفعه. هل تريد المتابعة؟")),
      onProgress:progress=>{
       if(progress.phase==="download"){
        const percent=progress.total?Math.min(100,Math.round(progress.loaded/progress.total*100)):0;
        mediaInfo.textContent=tr("Downloading AI screening model: ","جارٍ تنزيل نموذج فحص AI: ")+percent+"%";
       }else if(progress.phase==="verify"){
        mediaInfo.textContent=tr("Verifying AI model SHA-256...","جارٍ التحقق من بصمة SHA-256 لنموذج AI...");
       }else if(progress.phase==="initialize"){
        mediaInfo.textContent=tr("Initializing on-device video-frame screening...","جارٍ تهيئة فحص إطارات الفيديو على الجهاز...");
       }else if(progress.phase==="video-frame"){
        mediaInfo.textContent=tr("Screening video frame ","فحص إطار الفيديو ")+progress.index+"/"+progress.total;
       }
      }
     });
    }catch(error){
     reportData.aiVideo={status:"ENGINE_UNAVAILABLE",performed:false,error:String(error?.message||"Detectra video runtime unavailable").slice(0,240)};
    }
    const av=reportData.aiVideo||{status:"ENGINE_UNAVAILABLE",performed:false};
    aiEvidence=["Video frame AI screening status: "+av.status,"AI screening engine: Detectra v3 (TensorFold/detectra-v1)","Video frames sampled: "+(av.framesSampled||0),"Frames at or above image threshold 0.65: "+(av.framesFlagged||0),"Mean frame AI score: "+(Number.isFinite(av.meanProbability)?(av.meanProbability*100).toFixed(1)+"%":"NOT AVAILABLE"),"Per-frame AI scores: "+(av.frameScores||[]).map(v=>(v*100).toFixed(1)+"%").join(", "),"AI model SHA-256 verified: "+(av.modelSha256Verified?"YES":"NOT VERIFIED"),"AI model SHA-256: "+(av.modelSha256||"NOT AVAILABLE"),"AI inference: on-device WASM; video upload: NO","Limitation: image classifier applied to sampled video frames; thresholds not validated for video; not a dedicated face-swap/deepfake detector; audio not analyzed."];
    if(av.error)aiEvidence.push("Video AI screening error: "+av.error);
   }else{
    reportData.aiImage={status:"UNSUPPORTED_FORMAT",performed:false};
    reportData.aiVideo=null;
    aiEvidence=["AI screening: NOT PERFORMED — unsupported media format."];
   }
  if(file.type.startsWith("image/")){
   const img=document.createElement("img");img.className="preview";img.src=objectUrl;img.alt="Local image preview";
   await new Promise((resolve,reject)=>{img.onload=resolve;img.onerror=()=>reject(new Error("Image preview could not be loaded."));});
   preview.appendChild(img);
   let exifLines=[];
   if(file.type==="image/jpeg"){exif.hidden=false;exifLines=readJpegExif(await file.arrayBuffer());exif.textContent="Local EXIF review: "+exifLines.join(" | ");}
   else{exif.hidden=false;exifLines=["EXIF reader currently supports JPEG files only."];exif.textContent="EXIF reader currently supports JPEG files only.";}
   reportData.media=[
    "Result: "+(reportData.aiImage?.performed?"Local Detectra image screening and metadata review completed; full authenticity not established.":"Local metadata/provenance review completed; AI screening was not performed."),
    "Checked at: "+new Date().toISOString(),
    shaLine,
    "Hash scope: exact selected file bytes.",
     "EXIF observations (unverified metadata; embedded dates do not prove capture date): "+exifLines.join(" | "),
     "EXIF date/time is device-supplied metadata and was not independently verified as the original capture date.",
    "Malware scan: NOT PERFORMED.",

    "Authenticity: NOT ESTABLISHED.",
    ...c2paEvidence,
     ...aiEvidence,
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
    "Video frame samples: five local preview samples; "+(reportData.aiVideo?.performed?"Detectra screened "+reportData.aiVideo.framesSampled+" additional frames.":"AI frame screening was not performed.")+" Thumbnails are not included in this report.",
    "Malware scan: NOT PERFORMED.",
    "Audio analysis: NOT PERFORMED.",
    "AI-generation / manipulation analysis: "+(reportData.aiVideo?.performed?"Detectra image classifier screened sampled frames only; not a dedicated face-deepfake detector.":"NOT PERFORMED."),
    "Authenticity: NOT ESTABLISHED.",
    ...c2paEvidence,
     ...aiEvidence,
   ];
   mediaInfo.textContent=tr("Video preview and local frame screening completed; no file was uploaded.","اكتملت معاينة الفيديو وفحص الإطارات محلياً؛ لم يتم رفع الملف.");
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
 completeReport(new Date().toISOString());
  renderReport();go("report");
});

window.addEventListener("virifixo:analysis-complete",event=>{
 const source=event.detail&&event.detail.source;
 const keep=source==="SafeLink"?"safeLink":source==="QR Shield"?["qr","qrImage"]:source==="QR image"?"qrImage":null;
 if(keep)clearReportExcept(keep);
 beginReport();reportData.meta.scanStartedAt=null;completeReport(event.detail&&event.detail.checkedAt);renderReport();go("report");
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
window.virifixoNativeReportResult=(action,success,message)=>{
 if(action==="pdf"&&success&&reportData.meta){
  reportData.meta.pdfExportCompletedAt=new Date().toISOString();
  renderReport();
 }
 const checkActions=document.getElementById("checkReportActions");
 const checkStatus=document.getElementById("checkReportStatus");
 const unifiedStatus=document.getElementById("unifiedReportStatus");
 const isCheckPanelVisible=checkActions&&!checkActions.hidden;
 const status=isCheckPanelVisible?checkStatus:unifiedStatus;
 if(status)status.textContent=(success?"✓ ":"")+message;
};
function reportHtmlDocument(text){
 const escaped=String(text).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;");
 return "<!doctype html><html lang=\"ar\" dir=\"auto\"><head><meta charset=\"utf-8\"><meta name=\"viewport\" content=\"width=device-width,initial-scale=1\"><title>VIRIFIXO Evidence Report</title><style>body{font-family:Arial,'Noto Naskh Arabic',sans-serif;color:#111;margin:24px;font-size:12pt}h1{font-size:18pt}pre{white-space:pre-wrap;overflow-wrap:anywhere;direction:auto;unicode-bidi:plaintext;font-family:Arial,'Noto Naskh Arabic',sans-serif;line-height:1.6}</style></head><body><h1>VIRIFIXO — Evidence Report</h1><pre>"+escaped+"</pre></body></html>";
}
document.getElementById("shareUnifiedReport").addEventListener("click",async()=>{
 const text=getUnifiedReportText(),status=document.getElementById("unifiedReportStatus");
 try{
  if(window.VIRIFIXOAndroid&&typeof window.VIRIFIXOAndroid.shareText==="function"){
   window.VIRIFIXOAndroid.shareText("VIRIFIXO Evidence Report",text);
   status.textContent=tr("Android share menu opened. Select an app or destination to share the report.","تم فتح قائمة المشاركة في Android. اختر التطبيق أو الجهة لإرسال التقرير.");
   return;
  }
  if(typeof navigator.share==="function"){await navigator.share({title:"VIRIFIXO Evidence Report",text});status.textContent=tr("Share sheet opened. Nothing was sent unless you selected a destination.","تم فتح قائمة المشاركة. لم يتم إرسال شيء إلا بعد اختيار جهة المشاركة.");return;}
  status.textContent=tr("Sharing is unavailable on this device. Use Copy instead.","المشاركة غير متاحة على هذا الجهاز. استخدم النسخ.");
 }catch(error){status.textContent=tr("Sharing failed: ","تعذرت المشاركة: ")+(error.message||"");}
});
document.getElementById("saveUnifiedReport").addEventListener("click",()=>{
 const text=getUnifiedReportText(),meta=reportData.meta||beginReport(),status=document.getElementById("unifiedReportStatus");
 try{
  if(window.VIRIFIXOAndroid&&typeof window.VIRIFIXOAndroid.saveText==="function"){
   window.VIRIFIXOAndroid.saveText("VIRIFIXO Evidence Report","VIRIFIXO-"+meta.id+".txt",text);
   status.textContent=tr("Choose a folder and confirm Save. The file is not created until you confirm.","اختر مجلداً واضغط حفظ. لن يُنشأ الملف إلا بعد تأكيدك.");
   return;
  }
  const blob=new Blob([text],{type:"text/plain;charset=utf-8"}),url=URL.createObjectURL(blob),a=document.createElement("a");
  a.href=url;a.download="VIRIFIXO-"+meta.id+".txt";a.hidden=true;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);
  status.textContent=tr("A download was requested by the browser. Check its Downloads list.","أرسل المتصفح طلب تنزيل. راجع قائمة التنزيلات.");
 }catch(error){status.textContent=tr("Save failed: ","فشل الحفظ: ")+(error.message||"");}
});
document.getElementById("printUnifiedReport").addEventListener("click",()=>{
 const status=document.getElementById("unifiedReportStatus");
 if(!window.VIRIFIXOAndroid||typeof window.VIRIFIXOAndroid.printReport!=="function"){
  status.textContent=tr("PDF export is available in the Android app build; this browser preview does not expose Android printing.","تصدير PDF متاح في نسخة Android؛ معاينة المتصفح هذه لا توفر طباعة Android.");
  return;
 }
 const meta=reportData.meta||beginReport();
 meta.pdfExportStartedAt=new Date().toISOString();
 const text=getUnifiedReportText();
 try{
  window.VIRIFIXOAndroid.printReport("VIRIFIXO Evidence Report",reportHtmlDocument(text));
  status.textContent=tr("Android print screen opened. Choose Save as PDF and select a destination.","تم فتح شاشة الطباعة في Android. اختر حفظ كملف PDF ثم حدد مكان الحفظ.");
 }catch(error){status.textContent=tr("PDF export failed: ","فشل تصدير PDF: ")+(error.message||"");}
});

window.addEventListener("pagehide",()=>{if(objectUrl)URL.revokeObjectURL(objectUrl);});
