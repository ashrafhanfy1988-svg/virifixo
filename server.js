"use strict";
const express=require("express"),app=express();
app.set("trust proxy",1);
const VERIFY_RATE_LIMIT=30,VERIFY_WINDOW_MS=15*60*1000,verifyBuckets=new Map();
function verifyRateLimit(req,res,next){
 const now=Date.now(),ip=req.ip||req.socket.remoteAddress||"unknown";
 let bucket=verifyBuckets.get(ip);
 if(!bucket||now>=bucket.resetAt){bucket={count:0,resetAt:now+VERIFY_WINDOW_MS};verifyBuckets.set(ip,bucket);}
 if(verifyBuckets.size>10000){for(const [key,value] of verifyBuckets)if(now>=value.resetAt)verifyBuckets.delete(key);}
 res.setHeader("X-RateLimit-Limit",String(VERIFY_RATE_LIMIT));
 res.setHeader("X-RateLimit-Remaining",String(Math.max(0,VERIFY_RATE_LIMIT-bucket.count-1)));
 res.setHeader("X-RateLimit-Reset",String(Math.ceil(bucket.resetAt/1000)));
 if(bucket.count>=VERIFY_RATE_LIMIT){
  res.setHeader("Retry-After",String(Math.max(1,Math.ceil((bucket.resetAt-now)/1000))));
  return res.status(429).json({ok:false,error:"تم تجاوز الحد المؤقت لطلبات الفحص. يرجى الانتظار ثم المحاولة مجدداً."});
 }
 bucket.count++;return next();
}
const PORT=Number(process.env.PORT)||10000,VERSION="6.0",API_KEY=process.env.YOUTUBE_API_KEY||"";
const ORIGINS=new Set(["https://ashrafhanfy1988-svg.github.io","https://virifixo-desktop-preview.onrender.com","https://localhost"]);
app.disable("x-powered-by");
app.use((req,res,next)=>{
  res.setHeader("X-Content-Type-Options","nosniff");res.setHeader("Referrer-Policy","strict-origin-when-cross-origin");
  res.setHeader("X-Frame-Options","DENY");res.setHeader("Cache-Control","no-store");
  const o=req.headers.origin;if(o&&ORIGINS.has(o)){res.setHeader("Access-Control-Allow-Origin",o);res.setHeader("Vary","Origin");res.setHeader("Access-Control-Allow-Methods","GET, POST, OPTIONS");res.setHeader("Access-Control-Allow-Headers","Content-Type");}
  if(req.method==="OPTIONS")return o&&ORIGINS.has(o)?res.sendStatus(204):res.sendStatus(403);next();
});
app.use(express.json({limit:"10kb",strict:true}));
app.get("/",(q,s)=>s.json({service:"VIRIFIXO API",status:"running",version:VERSION,provider:"YouTube Data API v3",configured:!!API_KEY}));
app.get("/health",(q,s)=>s.status(API_KEY?200:503).json({ok:!!API_KEY,service:"VIRIFIXO API",status:API_KEY?"ready":"configuration_required",version:VERSION,provider:"YouTube Data API v3"}));
function parse(type,value){
 if(typeof value!=="string"||value.length>2048)throw Error("أدخل رابط YouTube صحيحاً لا يتجاوز 2048 حرفاً.");
 let u;try{u=new URL(value)}catch{throw Error("الرابط غير صالح.")}
 const h=u.hostname.toLowerCase().replace(/^www\./,"");
 if(u.protocol!=="https:"||u.username||u.password||u.port||!["youtube.com","m.youtube.com","youtu.be"].includes(h))throw Error("يسمح فقط بروابط YouTube الآمنة.");
 if(type==="video"){let id=h==="youtu.be"?u.pathname.split("/").filter(Boolean)[0]||"":u.pathname==="/watch"?u.searchParams.get("v")||"":(u.pathname.match(/^\/(?:shorts|embed|live)\/([^/]+)/)||[])[1]||"";if(!/^[A-Za-z0-9_-]{11}$/.test(id))throw Error("أدخل رابط فيديو YouTube صالحاً.");return {id};}
 if(h==="youtu.be")throw Error("أدخل رابط قناة وليس رابط فيديو.");
 let m=u.pathname.match(/^\/channel\/(UC[A-Za-z0-9_-]{22})\/?$/);if(m)return {id:m[1]};
 m=u.pathname.match(/^\/@([A-Za-z0-9._-]{3,})\/?$/);if(m)return {forHandle:m[1]};
 m=u.pathname.match(/^\/user\/([A-Za-z0-9._-]+)\/?$/);if(m)return {forUsername:m[1]};
 throw Error("يدعم فحص القنوات روابط /@handle أو /channel/UC… أو /user/username.");
}
async function api(resource,params){
 if(!API_KEY){let e=Error("يلزم إعداد YOUTUBE_API_KEY في Render لتفعيل YouTube Data API v3.");e.status=503;throw e;}
 const u=new URL("https://www.googleapis.com/youtube/v3/"+resource);for(const [k,v] of Object.entries({...params,key:API_KEY}))if(v!==undefined&&v!==null&&v!=="")u.searchParams.set(k,String(v));
 const r=await fetch(u,{signal:AbortSignal.timeout(15000)}),d=await r.json().catch(()=>({}));
 if(!r.ok){const why=d?.error?.errors?.[0]?.reason||"",msg=why==="quotaExceeded"||why==="dailyLimitExceeded"?"تم استنفاد حصة YouTube API اليومية. حاول لاحقاً.":d?.error?.message||"تعذر الاتصال بواجهة YouTube Data API.";let e=Error(msg);e.status=r.status===403?502:r.status;throw e;}return d;
}
const thumb=t=>t?.maxres?.url||t?.high?.url||t?.medium?.url||t?.default?.url||"";
const val=v=>v===undefined||v===null?null:v;
async function video(id){
 const d=await api("videos",{part:"snippet,statistics,contentDetails",id,maxResults:1}),x=d.items?.[0];
 if(!x){let e=Error("لم يعثر YouTube Data API على فيديو متاح. قد يكون محذوفاً أو خاصاً.");e.status=404;throw e;}
 const s=x.snippet||{},st=x.statistics||{},m=(x.contentDetails?.duration||"").match(/^PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?$/);
 const duration=m?Number(m[1]||0)*3600+Number(m[2]||0)*60+Number(m[3]||0):null;
 return {ok:true,type:"video",version:VERSION,videoId:id,title:s.title||"",channelTitle:s.channelTitle||"",channelId:s.channelId||"",channelUrl:s.channelId?"https://www.youtube.com/channel/"+s.channelId:"",thumbnailUrl:thumb(s.thumbnails),description:s.description||"",statistics:{views:val(st.viewCount),likes:val(st.likeCount),comments:val(st.commentCount),durationSeconds:duration,publishDate:s.publishedAt||null},source:"YouTube Data API v3",note:"بيانات عامة أعادتها YouTube Data API v3 وقت الفحص؛ عدم توفر بعض الحقول لا يعني وجود تلاعب، والبيانات لا تثبت أصالة المحتوى."};
}
async function channel(ref){
 const d=await api("channels",{part:"snippet,statistics",maxResults:1,...ref}),x=d.items?.[0];
 if(!x){let e=Error("لم يعثر YouTube Data API على قناة عامة مطابقة.");e.status=404;throw e;}
 const s=x.snippet||{},st=x.statistics||{};
 return {ok:true,type:"channel",version:VERSION,title:s.title||"",channelTitle:s.title||"",channelId:x.id||"",channelUrl:"https://www.youtube.com/channel/"+x.id,description:s.description||"",thumbnailUrl:thumb(s.thumbnails),statistics:{subscribers:val(st.subscriberCount),videoCount:val(st.videoCount),totalViews:val(st.viewCount),joinedDate:s.publishedAt||null},source:"YouTube Data API v3",note:"بيانات عامة أعادتها YouTube Data API v3؛ قد تكون أعداد المشتركين مخفية. هذه البيانات لا تثبت هوية القناة أو أصالة محتواها."};
}
app.post("/api/verify",verifyRateLimit,async(q,s)=>{
 const b=q.body;if(!b||typeof b!=="object"||Array.isArray(b))return s.status(400).json({ok:false,error:"أرسل طلب JSON صحيحاً."});
 if(!["video","channel"].includes(b.type))return s.status(400).json({ok:false,error:"نوع الفحص يجب أن يكون video أو channel."});
 try{const r=parse(b.type,b.url);return s.json(b.type==="video"?await video(r.id):await channel(r));}
 catch(e){console.error("VIRIFIXO verification error:",e.message);return s.status(e.status||(/timeout|aborted/i.test(e.message)?504:400)).json({ok:false,error:e.message||"تعذر إتمام الفحص."});}
});

const PHISHTANK_APP_KEY=process.env.PHISHTANK_APP_KEY||"";
function parseSafeLink(value){
 if(typeof value!=="string"||value.length>4096)throw Error("أدخل رابطاً لا يتجاوز 4096 حرفاً.");
 const raw=value.trim();let u;try{u=new URL(raw)}catch{throw Error("صيغة الرابط غير صحيحة.");}
 if(!["http:","https:"].includes(u.protocol)||u.username||u.password||!u.hostname||u.hostname==="localhost"||u.hostname.endsWith(".local"))throw Error("يسمح فقط بروابط HTTP أو HTTPS العامة دون بيانات دخول أو عناوين محلية.");
 u.hash="";return u.toString();
}
app.post("/api/safelink",verifyRateLimit,async(q,s)=>{
 const b=q.body;
 if(!b||typeof b!=="object"||Array.isArray(b))return s.status(400).json({ok:false,status:"NOT_CHECKED",error:"أرسل طلب JSON صحيحاً."});
 if(b.consent!==true)return s.status(400).json({ok:false,status:"NOT_CHECKED",error:"يلزم تأكيد موافقتك على إرسال الرابط إلى PhishTank لإجراء فحص السمعة."});
 let submittedUrl;try{submittedUrl=parseSafeLink(b.url);}catch(e){return s.status(400).json({ok:false,status:"NOT_CHECKED",error:e.message});}
 try{
  const form=new URLSearchParams({url:submittedUrl,format:"json"});
  if(PHISHTANK_APP_KEY)form.set("app_key",PHISHTANK_APP_KEY);
  const response=await fetch("https://checkurl.phishtank.com/checkurl/",{
   method:"POST",
   headers:{"Content-Type":"application/x-www-form-urlencoded; charset=UTF-8","Accept":"application/json","User-Agent":"VIRIFIXO/6.0 SafeLink reputation check"},
   body:form.toString(),
   signal:AbortSignal.timeout(12000)
  });
  const data=await response.json().catch(()=>null);
  if(!response.ok||!data||Number(data.meta?.status_code||response.status)!==200){
   const e=Error("لم يتمكن PhishTank من إكمال الاستعلام حالياً.");e.status=502;throw e;
  }
  const result=data.results||{};
  const asFlag=value=>value===true||["true","yes","y","1"].includes(String(value??"").toLowerCase());
  const inDatabase=asFlag(result.in_database),verified=inDatabase&&asFlag(result.verified),valid=inDatabase?(result.valid===undefined?null:asFlag(result.valid)):null;
  const status=verified?(valid===true?"PHISH_CONFIRMED":valid===false?"PHISH_INACTIVE":"PHISH_STATUS_UNKNOWN"):inDatabase?"MATCH_UNVERIFIED":"NO_MATCH";
  let detailUrl=null;
  const rawDetail=result.phish_detail_page||result.phish_detail_url;
  if(typeof rawDetail==="string")try{const detail=new URL(rawDetail,"https://phishtank.org");if(detail.protocol==="https:"&&["phishtank.org","www.phishtank.org"].includes(detail.hostname))detailUrl=detail.href;}catch{}
  return s.json({
   ok:true,status,provider:"PhishTank",
   inDatabase,verified,valid,
   verifiedAt:typeof result.verified_at==="string"?result.verified_at:null,
   detailUrl,
   checkedAt:new Date().toISOString(),
   message:status==="PHISH_CONFIRMED"?"A currently valid, verified phishing record was found in PhishTank. | تم العثور على سجل تصيد موثق وسارٍ حالياً في قاعدة PhishTank.":status==="PHISH_INACTIVE"?"A previously verified phishing record was found, but PhishTank currently marks it inactive; it is not reported as active phishing. | عُثر على سجل تصيد موثق سابقاً، لكن PhishTank تشير إلى أنه غير نشط حالياً؛ لا يُعرض كتصيد نشط.":status==="PHISH_STATUS_UNKNOWN"?"A verified PhishTank record was found, but its current activity status is unknown. | عُثر على سجل موثق في PhishTank، لكن حالة نشاطه الحالية غير معروفة.":status==="MATCH_UNVERIFIED"?"A database match was found in PhishTank, but it is not verified. | عُثر على الرابط في قاعدة PhishTank لكن لم يتم تأكيده.":"No matching record was found in PhishTank. | لم يتم العثور على مطابقة لهذا الرابط في قاعدة PhishTank.",
   disclaimer:"A missing match does not prove a URL is safe; results depend on PhishTank coverage and update time. The destination was not opened or downloaded. | عدم وجود مطابقة لا يثبت أن الرابط آمن؛ النتيجة تعتمد على تغطية قاعدة PhishTank ووقت تحديثها. لم يتم فتح الرابط أو تنزيل محتواه."
  });
 }catch(e){
  console.error("VIRIFIXO SafeLink reputation check failed:",e.message);
  const message=e.message||"تعذر إجراء فحص سمعة الرابط.";
  return s.status(e.status||502).json({ok:false,status:"NOT_CHECKED",provider:"PhishTank",message,error:message});
 }
});

app.use((q,s)=>s.status(404).json({ok:false,error:"المسار المطلوب غير موجود."}));
app.use((e,q,s,n)=>{if(s.headersSent)return n(e);if(e instanceof SyntaxError&&e.status===400&&"body"in e)return s.status(400).json({ok:false,error:"صيغة JSON غير صحيحة."});console.error("VIRIFIXO API error:",e.message);return s.status(500).json({ok:false,error:"حدث خطأ داخلي في الخادم."});});
if(require.main===module)app.listen(PORT,"0.0.0.0",()=>console.log("VIRIFIXO API "+VERSION+" listening on port "+PORT));
module.exports=app;
