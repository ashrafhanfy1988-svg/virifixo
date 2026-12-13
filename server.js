"use strict";
const express=require("express"),app=express();
const PORT=Number(process.env.PORT)||10000,API_VERSION="5.6",API_KEY=process.env.YOUTUBE_API_KEY||"";
const IS_STAGING=process.env.VIRIFIXO_ENVIRONMENT==="staging";
const PRODUCTION_ORIGIN="https://ashrafhanfy1988-svg.github.io";
const STAGING_ALLOWED_ORIGIN=(process.env.STAGING_ALLOWED_ORIGIN||"").trim();
const ORIGINS=new Set(IS_STAGING
 ? (STAGING_ALLOWED_ORIGIN?[STAGING_ALLOWED_ORIGIN]:[])
 : [PRODUCTION_ORIGIN]);
app.disable("x-powered-by");
// Configure this to match the verified Render ingress topology.
const trustProxyRaw=process.env.TRUST_PROXY_HOPS===undefined?"1":process.env.TRUST_PROXY_HOPS;
if(!/^(0|[1-9][0-9]*)$/.test(trustProxyRaw)||Number(trustProxyRaw)>10)throw Error("TRUST_PROXY_HOPS must be an integer between 0 and 10.");
app.set("trust proxy",Number(trustProxyRaw));
app.use((req,res,next)=>{
  res.setHeader("X-Content-Type-Options","nosniff");res.setHeader("Referrer-Policy","strict-origin-when-cross-origin");res.setHeader("Content-Security-Policy","default-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'");
  res.setHeader("X-Frame-Options","DENY");res.setHeader("Cache-Control","no-store");
  res.setHeader("Permissions-Policy","camera=(), microphone=(), geolocation=()");
  if(req.secure)res.setHeader("Strict-Transport-Security","max-age=31536000");
  const o=req.headers.origin;if(o&&ORIGINS.has(o)){res.setHeader("Access-Control-Allow-Origin",o);res.setHeader("Vary","Origin");res.setHeader("Access-Control-Allow-Methods","GET, POST, OPTIONS");res.setHeader("Access-Control-Allow-Headers","Content-Type");}
  if(req.method==="OPTIONS")return o&&ORIGINS.has(o)?res.sendStatus(204):res.sendStatus(403);next();
});
app.use(express.json({limit:"10kb",strict:true}));

// Lightweight per-instance fixed-window protection for the public demo endpoint.
// For multiple server instances, replace this in-memory store with a shared store.
const RATE_WINDOW_MS=15*60*1000,RATE_LIMIT=30;
const maxRateBucketsRaw=process.env.VIRIFIXO_RATE_MAX_BUCKETS===undefined?"10000":process.env.VIRIFIXO_RATE_MAX_BUCKETS;
if(!/^[1-9][0-9]*$/.test(maxRateBucketsRaw)||Number(maxRateBucketsRaw)>10000)throw Error("VIRIFIXO_RATE_MAX_BUCKETS must be an integer between 1 and 10000.");
const MAX_RATE_BUCKETS=Number(maxRateBucketsRaw);
const rateBuckets=new Map();let rateChecks=0;
function youtubeRateLimit(req,res,next){
 const now=Date.now(),key=req.ip||req.socket.remoteAddress||"unknown";
 let bucket=rateBuckets.get(key);
 if(!bucket||now-bucket.start>=RATE_WINDOW_MS){
  if(!bucket){
   for(const [ip,item] of rateBuckets)if(now-item.start>=RATE_WINDOW_MS)rateBuckets.delete(ip);
   // Never evict an active client's bucket: doing so would reset its rate-limit window.
   if(rateBuckets.size>=MAX_RATE_BUCKETS){
    res.setHeader("Retry-After","60");
    return res.status(429).json({ok:false,error:"خدمة الفحص مشغولة مؤقتاً. يرجى المحاولة بعد قليل."});
   }
  }
  bucket={start:now,count:0};rateBuckets.set(key,bucket);
 }
 bucket.count++;
 if(++rateChecks%250===0){
  for(const [ip,item] of rateBuckets)if(now-item.start>=RATE_WINDOW_MS)rateBuckets.delete(ip);
 }
 if(bucket.count>RATE_LIMIT){
  const retry=Math.max(1,Math.ceil((bucket.start+RATE_WINDOW_MS-now)/1000));
  res.setHeader("Retry-After",String(retry));
  return res.status(429).json({ok:false,error:"تم تجاوز الحد المؤقت لطلبات الفحص. يرجى المحاولة بعد قليل."});
 }
 next();
}
app.get("/",(q,s)=>s.json({service:"VIRIFIXO API",status:"running",version:API_VERSION,provider:"YouTube Data API v3",configured:!!API_KEY}));
app.get("/health",(q,s)=>s.status(API_KEY?200:503).json({ok:!!API_KEY,service:"VIRIFIXO API",status:API_KEY?"ready":"configuration_required",version:API_VERSION,provider:"YouTube Data API v3"}));
const { analyzeUrl: analyzeSafeLink } = require("./lib/safelink");

// Keep SafeLink's request budget independent from the YouTube API quota limiter.
const safeLinkRateBuckets = new Map();
let safeLinkRateChecks = 0;
function safeLinkRateLimit(req,res,next){
 const now=Date.now(),key=req.ip||req.socket.remoteAddress||"unknown";
 let bucket=safeLinkRateBuckets.get(key);
 if(!bucket||now-bucket.start>=RATE_WINDOW_MS){
  if(!bucket){
   for(const [ip,item] of safeLinkRateBuckets)if(now-item.start>=RATE_WINDOW_MS)safeLinkRateBuckets.delete(ip);
   if(safeLinkRateBuckets.size>=MAX_RATE_BUCKETS){
    res.setHeader("Retry-After","60");
    return res.status(429).json({ok:false,error:"خدمة تحليل الروابط مشغولة مؤقتاً. يرجى المحاولة بعد قليل."});
   }
  }
  bucket={start:now,count:0};safeLinkRateBuckets.set(key,bucket);
 }
 bucket.count++;
 if(++safeLinkRateChecks%250===0){
  for(const [ip,item] of safeLinkRateBuckets)if(now-item.start>=RATE_WINDOW_MS)safeLinkRateBuckets.delete(ip);
 }
 if(bucket.count>RATE_LIMIT){
  const retry=Math.max(1,Math.ceil((bucket.start+RATE_WINDOW_MS-now)/1000));
  res.setHeader("Retry-After",String(retry));
  return res.status(429).json({ok:false,error:"تم تجاوز الحد المؤقت لطلبات تحليل الروابط. يرجى المحاولة بعد قليل."});
 }
 next();
}

function parse(type,value){
 if(typeof value!=="string"||value.length>2048)throw Error("أدخل رابط YouTube صحيحاً لا يتجاوز 2048 حرفاً.");
 let u;try{u=new URL(value)}catch{throw Error("الرابط غير صالح.")}
 const h=u.hostname.toLowerCase().replace(/^www\./,"");
 if(u.protocol!=="https:"||u.username||u.password||u.port||!["youtube.com","m.youtube.com","youtu.be"].includes(h))throw Error("يسمح فقط بروابط YouTube الآمنة.");
 if(type==="video"){
  let id="";
  if(h==="youtu.be"){
   const segments=u.pathname.split("/").filter(Boolean);
   id=segments.length===1?segments[0]:"";
  }else if(u.pathname==="/watch"){
   id=u.searchParams.get("v")||"";
  }else{
   id=(u.pathname.match(/^\/(?:shorts|embed|live)\/([A-Za-z0-9_-]{11})\/?$/)||[])[1]||"";
  }
  if(!/^[A-Za-z0-9_-]{11}$/.test(id))throw Error("أدخل رابط فيديو YouTube صالحاً.");
  return {id};
 }
 if(h==="youtu.be")throw Error("أدخل رابط قناة وليس رابط فيديو.");
 let m=u.pathname.match(/^\/channel\/(UC[A-Za-z0-9_-]{22})\/?$/);if(m)return {id:m[1]};
 m=u.pathname.match(/^\/@([A-Za-z0-9._-]{3,})\/?$/);if(m)return {forHandle:m[1]};
 m=u.pathname.match(/^\/user\/([A-Za-z0-9._-]+)\/?$/);if(m)return {forUsername:m[1]};
 throw Error("يدعم فحص القنوات روابط /@handle أو /channel/UC… أو /user/username.");
}
async function api(resource,params){
 if(!API_KEY){let e=Error("يلزم إعداد YOUTUBE_API_KEY في Render لتفعيل YouTube Data API v3.");e.status=503;throw e;}
 const u=new URL("https://www.googleapis.com/youtube/v3/"+resource);for(const [k,v] of Object.entries(params))if(v!==undefined&&v!==null&&v!=="")u.searchParams.set(k,String(v));
 const r=await fetch(u,{headers:{"X-Goog-Api-Key":API_KEY},redirect:"error",signal:AbortSignal.timeout(15000)}),d=await r.json().catch(()=>({}));
 if(!r.ok){
  const why=d?.error?.errors?.[0]?.reason||"";
  let msg="تعذر إكمال الطلب من YouTube Data API. يرجى المحاولة لاحقاً.",status=502;
  if(why==="quotaExceeded"||why==="dailyLimitExceeded"){msg="تم استنفاد حصة YouTube API اليومية. حاول لاحقاً.";status=503;}
  else if(why==="rateLimitExceeded"||why==="userRateLimitExceeded"){msg="تم تجاوز معدل طلبات YouTube API المسموح. يرجى المحاولة لاحقاً.";status=429;}
  else if(why==="keyInvalid"||why==="ipRefererBlocked"||why==="accessNotConfigured"){msg="خدمة YouTube API غير مهيأة حالياً. يرجى المحاولة لاحقاً.";status=503;}
  const e=Error(msg);e.status=status;e.code=why||"youtube_api_error";throw e;
 }
 return d;
}
const thumb=t=>t?.maxres?.url||t?.high?.url||t?.medium?.url||t?.default?.url||"";
const val=v=>v===undefined||v===null?null:v;
async function video(id){
 const d=await api("videos",{part:"snippet,statistics,contentDetails",id,maxResults:1}),x=d.items?.[0];
 if(!x){let e=Error("لم يعثر YouTube Data API على فيديو متاح. قد يكون محذوفاً أو خاصاً.");e.status=404;throw e;}
 const s=x.snippet||{},st=x.statistics||{};
 return {ok:true,type:"video",version:API_VERSION,videoId:id,title:s.title||"",channelTitle:s.channelTitle||"",channelId:s.channelId||"",channelUrl:s.channelId?"https://www.youtube.com/channel/"+s.channelId:"",thumbnailUrl:thumb(s.thumbnails),description:s.description||"",statistics:{views:val(st.viewCount),likes:val(st.likeCount),comments:val(st.commentCount),duration:val(x.contentDetails?.duration),publishDate:s.publishedAt||null},source:"YouTube Data API v3",note:"بيانات عامة أعادتها YouTube Data API v3 وقت الفحص؛ عدم توفر بعض الحقول لا يعني وجود تلاعب، والبيانات لا تثبت أصالة المحتوى."};
}
async function channel(ref){
 const d=await api("channels",{part:"snippet,statistics",maxResults:1,...ref}),x=d.items?.[0];
 if(!x){let e=Error("لم يعثر YouTube Data API على قناة عامة مطابقة.");e.status=404;throw e;}
 const s=x.snippet||{},st=x.statistics||{};
 return {ok:true,type:"channel",version:API_VERSION,title:s.title||"",channelTitle:s.title||"",channelId:x.id||"",channelUrl:"https://www.youtube.com/channel/"+x.id,description:s.description||"",thumbnailUrl:thumb(s.thumbnails),statistics:{subscribers:val(st.subscriberCount),videoCount:val(st.videoCount),totalViews:val(st.viewCount),joinedDate:s.publishedAt||null},source:"YouTube Data API v3",note:"بيانات عامة أعادتها YouTube Data API v3؛ قد تكون أعداد المشتركين مخفية. هذه البيانات لا تثبت هوية القناة أو أصالة محتواها."};
}
app.post("/api/verify",youtubeRateLimit,async(q,s)=>{
 const b=q.body;if(!b||typeof b!=="object"||Array.isArray(b))return s.status(400).json({ok:false,error:"أرسل طلب JSON صحيحاً."});
 if(!["video","channel"].includes(b.type))return s.status(400).json({ok:false,error:"نوع الفحص يجب أن يكون video أو channel."});
 try{let r;try{r=parse(b.type,b.url)}catch(error){error.status=400;throw error;}return s.json(b.type==="video"?await video(r.id):await channel(r));}
 catch(e){
  const timeout=e.name==="AbortError"||e.name==="TimeoutError"||/timeout|aborted/i.test(e.message);
  const status=e.status||(timeout?504:502);
  const safeMessage=e.status?e.message:(timeout?"انتهت مهلة الاتصال بخدمة الفحص. يرجى المحاولة لاحقاً.":"تعذر الاتصال بخدمة الفحص حالياً. يرجى المحاولة لاحقاً.");
  const safeCode=e.code|| (timeout?"upstream_timeout":e.status?"application_error":"upstream_connection_error");
  console.warn("VIRIFIXO verification request failed:",status,safeCode);
  return s.status(status).json({ok:false,error:safeMessage});
 }
});
app.post("/api/safelink/analyze",safeLinkRateLimit,(q,s)=>{
 const b=q.body;
 if(!b||typeof b!=="object"||Array.isArray(b))return s.status(400).json({ok:false,error:"أرسل طلب JSON صحيحاً."});
 const result=analyzeSafeLink(b.url);
 return s.status(result.ok?200:400).json(result);
});
app.use((q,s)=>s.status(404).json({ok:false,error:"المسار المطلوب غير موجود."}));
app.use((e,q,s,n)=>{if(s.headersSent)return n(e);if(e.type==="entity.too.large"||e.status===413)return s.status(413).json({ok:false,error:"حجم الطلب أكبر من الحد المسموح (10KB)."});if(e instanceof SyntaxError&&e.status===400&&"body"in e)return s.status(400).json({ok:false,error:"صيغة JSON غير صحيحة."});console.error("VIRIFIXO API internal error:",e.status||500,e.name||"Error");return s.status(500).json({ok:false,error:"حدث خطأ داخلي في الخادم."});});
app.listen(PORT,"0.0.0.0",()=>console.log("VIRIFIXO API "+API_VERSION+" listening on port "+PORT));
