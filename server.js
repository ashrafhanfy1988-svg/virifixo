"use strict";
const express=require("express"),app=express();
const {parse}=require("./lib/youtube-url");
const PORT=Number(process.env.PORT)||10000,VERSION="5.5",API_KEY=process.env.YOUTUBE_API_KEY||"";
const RATE_LIMIT_WINDOW_MS=60000,RATE_LIMIT_MAX=Math.max(1,Number(process.env.VERIFY_RATE_LIMIT_MAX)||30),rateLimitBuckets=new Map();
const ORIGINS=new Set(["https://ashrafhanfy1988-svg.github.io","https://localhost"]);
app.disable("x-powered-by");
// Render runs behind one trusted proxy; use the client IP for per-client throttling.
app.set("trust proxy",1);
function rateLimitExceeded(ip,now=Date.now()){
 let bucket=rateLimitBuckets.get(ip);
 if(!bucket||bucket.resetAt<=now){bucket={count:0,resetAt:now+RATE_LIMIT_WINDOW_MS};rateLimitBuckets.set(ip,bucket);}
 if(bucket.count>=RATE_LIMIT_MAX)return Math.max(1,Math.ceil((bucket.resetAt-now)/1000));
 bucket.count++;
 if(rateLimitBuckets.size>5000){for(const [key,value] of rateLimitBuckets){if(value.resetAt<=now)rateLimitBuckets.delete(key);}while(rateLimitBuckets.size>4000){rateLimitBuckets.delete(rateLimitBuckets.keys().next().value);}}
 return 0;
}
app.use((req,res,next)=>{
  res.setHeader("X-Content-Type-Options","nosniff");res.setHeader("Referrer-Policy","strict-origin-when-cross-origin");
  res.setHeader("X-Frame-Options","DENY");res.setHeader("Cache-Control","no-store");
  const o=req.headers.origin;if(o&&ORIGINS.has(o)){res.setHeader("Access-Control-Allow-Origin",o);res.setHeader("Vary","Origin");res.setHeader("Access-Control-Allow-Methods","GET, POST, OPTIONS");res.setHeader("Access-Control-Allow-Headers","Content-Type");}
  if(req.method==="OPTIONS")return o&&ORIGINS.has(o)?res.sendStatus(204):res.sendStatus(403);next();
});
app.use(express.json({limit:"10kb",strict:true}));
app.get("/",(q,s)=>s.json({service:"VIRIFIXO API",status:"running",version:VERSION,provider:"YouTube Data API v3",configured:!!API_KEY}));
app.get("/health",(q,s)=>s.status(API_KEY?200:503).json({ok:!!API_KEY,service:"VIRIFIXO API",status:API_KEY?"ready":"configuration_required",version:VERSION,provider:"YouTube Data API v3"}));
async function api(resource,params,requestSignal){
 if(!API_KEY){let e=Error("يلزم إعداد YOUTUBE_API_KEY في Render لتفعيل YouTube Data API v3.");e.status=503;throw e;}
 const u=new URL("https://www.googleapis.com/youtube/v3/"+resource);for(const [k,v] of Object.entries({...params,key:API_KEY}))if(v!==undefined&&v!==null&&v!=="")u.searchParams.set(k,String(v));
 let r;
 try {
  const timeoutSignal=AbortSignal.timeout(15000);
  const signal=requestSignal?AbortSignal.any([requestSignal,timeoutSignal]):timeoutSignal;
  r=await fetch(u,{signal});
 } catch(cause) {
  if(requestSignal?.aborted){let e=Error("أُغلق اتصال العميل قبل اكتمال الفحص.");e.status=499;throw e;}
  const timedOut=cause?.name==="TimeoutError"||cause?.name==="AbortError"||/timeout|aborted/i.test(cause?.message||"");
  let e=Error(timedOut?"انتهت مهلة الاتصال بواجهة YouTube Data API. حاول لاحقاً.":"تعذر الاتصال بواجهة YouTube Data API. حاول لاحقاً.");
  e.status=timedOut?504:502;
  throw e;
 }
 let d;
 try { d=await r.json(); }
 catch {
  let e=Error("أعادت واجهة YouTube Data API استجابة غير صالحة.");
  e.status=502;
  throw e;
 }
 if(!r.ok){const why=d?.error?.errors?.[0]?.reason||"",msg=why==="quotaExceeded"||why==="dailyLimitExceeded"?"تم استنفاد حصة YouTube API اليومية. حاول لاحقاً.":"تعذر إكمال طلب YouTube Data API.";let e=Error(msg);e.status=r.status===403?502:r.status;throw e;}return d;
}
const thumb=t=>t?.maxres?.url||t?.high?.url||t?.medium?.url||t?.default?.url||"";
const val=v=>v===undefined||v===null?null:v;
async function video(id,signal){
 const d=await api("videos",{part:"snippet,statistics,contentDetails",id,maxResults:1},signal),x=d.items?.[0];
 if(!x){let e=Error("لم يعثر YouTube Data API على فيديو متاح. قد يكون محذوفاً أو خاصاً.");e.status=404;throw e;}
 const s=x.snippet||{},st=x.statistics||{},m=(x.contentDetails?.duration||"").match(/^PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?$/);
 const duration=m?Number(m[1]||0)*3600+Number(m[2]||0)*60+Number(m[3]||0):null;
 return {ok:true,type:"video",version:VERSION,videoId:id,title:s.title||"",channelTitle:s.channelTitle||"",channelId:s.channelId||"",channelUrl:s.channelId?"https://www.youtube.com/channel/"+s.channelId:"",thumbnailUrl:thumb(s.thumbnails),description:s.description||"",statistics:{views:val(st.viewCount),likes:val(st.likeCount),comments:val(st.commentCount),durationSeconds:duration,publishDate:s.publishedAt||null},source:"YouTube Data API v3",note:"بيانات عامة أعادتها YouTube Data API v3 وقت الفحص؛ عدم توفر بعض الحقول لا يعني وجود تلاعب، والبيانات لا تثبت أصالة المحتوى."};
}
async function channel(ref,signal){
 const d=await api("channels",{part:"snippet,statistics",maxResults:1,...ref},signal),x=d.items?.[0];
 if(!x){let e=Error("لم يعثر YouTube Data API على قناة عامة مطابقة.");e.status=404;throw e;}
 const s=x.snippet||{},st=x.statistics||{};
 return {ok:true,type:"channel",version:VERSION,title:s.title||"",channelTitle:s.title||"",channelId:x.id||"",channelUrl:"https://www.youtube.com/channel/"+x.id,description:s.description||"",thumbnailUrl:thumb(s.thumbnails),statistics:{subscribers:val(st.subscriberCount),videoCount:val(st.videoCount),totalViews:val(st.viewCount),joinedDate:s.publishedAt||null},source:"YouTube Data API v3",note:"بيانات عامة أعادتها YouTube Data API v3؛ قد تكون أعداد المشتركين مخفية. هذه البيانات لا تثبت هوية القناة أو أصالة محتواها."};
}
app.post("/api/verify",async(q,s)=>{
 const b=q.body;if(!b||typeof b!=="object"||Array.isArray(b))return s.status(400).json({ok:false,error:"أرسل طلب JSON صحيحاً."});
 if(!["video","channel"].includes(b.type))return s.status(400).json({ok:false,error:"نوع الفحص يجب أن يكون video أو channel."});
 try{const r=parse(b.type,b.url);const retryAfter=rateLimitExceeded(q.ip||q.socket.remoteAddress||"unknown");if(retryAfter){s.setHeader("Retry-After",String(retryAfter));return s.status(429).json({ok:false,error:"تم تجاوز عدد طلبات الفحص المسموح مؤقتاً. انتظر قليلاً ثم حاول مجدداً."});}const controller=new AbortController();s.on("close",()=>{if(!s.writableEnded)controller.abort();});return s.json(b.type==="video"?await video(r.id,controller.signal):await channel(r,controller.signal));}
 catch(e){console.error("VIRIFIXO verification request failed; status:",e.status||"internal");return s.status(e.status||(/timeout|aborted/i.test(e.message)?504:400)).json({ok:false,error:e.message||"تعذر إتمام الفحص."});}
});
app.use((q,s)=>s.status(404).json({ok:false,error:"المسار المطلوب غير موجود."}));
app.use((e,q,s,n)=>{if(s.headersSent)return n(e);if(e?.type==="entity.too.large")return s.status(413).json({ok:false,error:"حجم الطلب أكبر من الحد المسموح (10KB)."});if(e instanceof SyntaxError&&e.status===400&&"body"in e)return s.status(400).json({ok:false,error:"صيغة JSON غير صحيحة."});console.error("VIRIFIXO API middleware error; type:",e?.type||"internal");return s.status(500).json({ok:false,error:"حدث خطأ داخلي في الخادم."});});
if(require.main===module){app.listen(PORT,"0.0.0.0",()=>console.log("VIRIFIXO API "+VERSION+" listening on port "+PORT));}
module.exports=app;
