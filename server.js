"use strict";
const express=require("express"),app=express();
const PORT=Number(process.env.PORT)||10000,VERSION="5.7",API_KEY=process.env.YOUTUBE_API_KEY||"",WEBRISK_API_KEY=process.env.GOOGLE_WEBRISK_API_KEY||"";
const ORIGINS=new Set(["https://ashrafhanfy1988-svg.github.io","https://localhost"]);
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
const { parseYouTubeUrl: parse } = require("./lib/youtube-url");
const { normalizeWebRiskUrl, lookupWebRisk, createLookupRateLimiter } = require("./lib/webrisk");
const allowWebRiskLookup = createLookupRateLimiter();
async function api(resource,params){
 if(!API_KEY){const e=Error("يلزم إعداد YOUTUBE_API_KEY في Render لتفعيل YouTube Data API v3.");e.status=503;e.code="api_key_missing";throw e;}
 const u=new URL("https://www.googleapis.com/youtube/v3/"+resource);for(const [k,v] of Object.entries(params))if(v!==undefined&&v!==null&&v!=="")u.searchParams.set(k,String(v));
 const r=await fetch(u,{headers:{"X-Goog-Api-Key":API_KEY},redirect:"error",signal:AbortSignal.timeout(15000)}),d=await r.json().catch(()=>({}));
 if(!r.ok){
  const why=d?.error?.errors?.[0]?.reason||"";
  let msg="تعذر إكمال الطلب من YouTube Data API. يرجى المحاولة لاحقاً.",status=502;
  if(why==="quotaExceeded"||why==="dailyLimitExceeded"){msg="تم استنفاد حصة YouTube API اليومية. حاول لاحقاً.";status=503;}
  else if(why==="rateLimitExceeded"||why==="userRateLimitExceeded"){msg="تم تجاوز معدل طلبات YouTube API المسموح. يرجى المحاولة لاحقاً.";status=429;}
  else if(why==="keyInvalid"||why==="ipRefererBlocked"||why==="accessNotConfigured"){msg="خدمة YouTube API غير مهيأة حالياً. يرجى المحاولة لاحقاً.";status=503;}
  const safeReasons=new Set(["quotaExceeded","dailyLimitExceeded","rateLimitExceeded","userRateLimitExceeded","keyInvalid","ipRefererBlocked","accessNotConfigured"]);
  const e=Error(msg);e.status=status;e.code=safeReasons.has(why)?why:"youtube_api_error";throw e;
 }
 return d;
}
const thumb=t=>t?.maxres?.url||t?.high?.url||t?.medium?.url||t?.default?.url||"";
const val=v=>v===undefined||v===null?null:v;
async function video(id){
 const d=await api("videos",{part:"snippet,statistics,contentDetails",id,maxResults:1}),x=d.items?.[0];
 if(!x){const e=Error("لم يعثر YouTube Data API على فيديو متاح. قد يكون محذوفاً أو خاصاً.");e.status=404;e.code="video_not_found";throw e;}
 const s=x.snippet||{},st=x.statistics||{},m=(x.contentDetails?.duration||"").match(/^PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?$/);
 const duration=m?Number(m[1]||0)*3600+Number(m[2]||0)*60+Number(m[3]||0):null;
 return {ok:true,type:"video",version:VERSION,videoId:id,title:s.title||"",channelTitle:s.channelTitle||"",channelId:s.channelId||"",channelUrl:s.channelId?"https://www.youtube.com/channel/"+s.channelId:"",thumbnailUrl:thumb(s.thumbnails),description:s.description||"",statistics:{views:val(st.viewCount),likes:val(st.likeCount),comments:val(st.commentCount),durationSeconds:duration,publishDate:s.publishedAt||null},source:"YouTube Data API v3",note:"بيانات عامة أعادتها YouTube Data API v3 وقت الفحص؛ عدم توفر بعض الحقول لا يعني وجود تلاعب، والبيانات لا تثبت أصالة المحتوى."};
}
async function channel(ref){
 const d=await api("channels",{part:"snippet,statistics",maxResults:1,...ref}),x=d.items?.[0];
 if(!x){const e=Error("لم يعثر YouTube Data API على قناة عامة مطابقة.");e.status=404;e.code="channel_not_found";throw e;}
 const s=x.snippet||{},st=x.statistics||{};
 return {ok:true,type:"channel",version:VERSION,title:s.title||"",channelTitle:s.title||"",channelId:x.id||"",channelUrl:"https://www.youtube.com/channel/"+x.id,description:s.description||"",thumbnailUrl:thumb(s.thumbnails),statistics:{subscribers:val(st.subscriberCount),videoCount:val(st.videoCount),totalViews:val(st.viewCount),joinedDate:s.publishedAt||null},source:"YouTube Data API v3",note:"بيانات عامة أعادتها YouTube Data API v3؛ قد تكون أعداد المشتركين مخفية. هذه البيانات لا تثبت هوية القناة أو أصالة محتواها."};
}
app.post("/api/verify",async(q,s)=>{
 const b=q.body;if(!b||typeof b!=="object"||Array.isArray(b))return s.status(400).json({ok:false,error:"أرسل طلب JSON صحيحاً."});
 if(!["video","channel"].includes(b.type))return s.status(400).json({ok:false,error:"نوع الفحص يجب أن يكون video أو channel."});
 try{
  let r;try{r=parse(b.type,b.url)}catch(error){error.status=400;error.code="invalid_youtube_url";throw error;}
  return s.json(b.type==="video"?await video(r.id):await channel(r));
 }catch(e){
  const timeout=e.name==="AbortError"||e.name==="TimeoutError"||/timeout|aborted/i.test(e.message);
  const status=e.status||(timeout?504:502);
  const safeMessage=e.status?e.message:(timeout?"انتهت مهلة الاتصال بخدمة الفحص. يرجى المحاولة لاحقاً.":"تعذر الاتصال بخدمة الفحص حالياً. يرجى المحاولة لاحقاً.");
  const safeCode=e.code||(timeout?"upstream_timeout":"upstream_connection_error");
  console.warn("VIRIFIXO verification request failed:",status,safeCode);
  return s.status(status).json({ok:false,error:safeMessage});
 }
});
app.post("/api/safelink/check",async(q,s)=>{
 const b=q.body;
 if(!b||typeof b!=="object"||Array.isArray(b))return s.status(400).json({ok:false,status:"NOT_CHECKED",error:"أرسل طلب JSON صحيحاً."});
 if(b.consent!==true)return s.status(400).json({ok:false,status:"NOT_CHECKED",code:"consent_required",error:"يلزم موافقة صريحة قبل إرسال الرابط لخدمة السمعة الخارجية."});
 let normalized;
 try{normalized=normalizeWebRiskUrl(b.url)}catch(e){
  return s.status(400).json({ok:false,status:"NOT_CHECKED",code:e.code||"invalid_url",error:e.message});
 }
 if(!WEBRISK_API_KEY)return s.status(503).json({ok:false,status:"NOT_CHECKED",provider:"Google Web Risk Lookup API",code:"provider_not_configured",error:"فحص السمعة عبر الإنترنت غير مهيأ؛ الفحص المحلي فقط متاح حالياً."});
 if(!allowWebRiskLookup())return s.status(429).json({ok:false,status:"UNAVAILABLE",provider:"Google Web Risk Lookup API",code:"local_rate_limited",error:"تم بلوغ حد فحوص الروابط المؤقت. حاول لاحقاً."});
 try{
  return s.json(await lookupWebRisk(normalized,{apiKey:WEBRISK_API_KEY}));
 }catch(e){
  const status=e.status||502,code=e.code||"provider_unavailable";
  console.warn("VIRIFIXO URL reputation lookup failed:",status,code);
  const error=status===504?"انتهت مهلة فحص السمعة عبر الإنترنت.":status===503?"خدمة السمعة غير متاحة أو لم تقبل الطلب حالياً.":"تعذر إكمال فحص السمعة عبر الإنترنت.";
  return s.status(status).json({ok:false,status:"UNAVAILABLE",provider:"Google Web Risk Lookup API",code,error});
 }
});
app.use((q,s)=>s.status(404).json({ok:false,error:"المسار المطلوب غير موجود."}));
app.use((e,q,s,n)=>{
 if(s.headersSent)return n(e);
 if(e.type==="entity.too.large"||e.status===413)return s.status(413).json({ok:false,error:"حجم الطلب أكبر من الحد المسموح (10KB)."});
 if(e instanceof SyntaxError&&e.status===400&&"body"in e)return s.status(400).json({ok:false,error:"صيغة JSON غير صحيحة."});
 console.error("VIRIFIXO API internal error:",e.status||500,e.name||"Error");
 return s.status(500).json({ok:false,error:"حدث خطأ داخلي في الخادم."});
});
app.listen(PORT,"0.0.0.0",()=>console.log("VIRIFIXO API "+VERSION+" listening on port "+PORT));
