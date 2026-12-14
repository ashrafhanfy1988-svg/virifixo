"use strict";
const {test}=require("node:test");
const assert=require("node:assert/strict");
const {spawn}=require("node:child_process");
const net=require("node:net");
const fs=require("node:fs/promises");
const os=require("node:os");
const path=require("node:path");

async function freePort(){
 return await new Promise((resolve,reject)=>{
  const server=net.createServer();
  server.once("error",reject);
  server.listen(0,"127.0.0.1",()=>{const port=server.address().port;server.close(err=>err?reject(err):resolve(port));});
 });
}

test("isolated HTTP integration checks for VIRIFIXO API",async()=>{
 const port=await freePort();
 const child=spawn(process.execPath,["server.js"],{
  cwd:process.cwd(),
  env:{...process.env,PORT:String(port),YOUTUBE_API_KEY:"",CORS_ALLOWED_ORIGINS:"https://ashrafhanfy1988-svg.github.io,https://virifixo-staging.pages.dev,https://localhost"},
  stdio:["ignore","pipe","pipe"]
 });
 let logs="";
 child.stdout.on("data",x=>logs+=x.toString());
 child.stderr.on("data",x=>logs+=x.toString());
 const base="http://127.0.0.1:"+port;
 const request=async(path,options={})=>fetch(base+path,options);
 try{
  let ready=false,lastError;
  for(let i=0;i<60;i++){
   if(child.exitCode!==null)throw Error("API process exited early: "+logs);
   try{const r=await request("/");if(r.ok){ready=true;break;}}catch(e){lastError=e;}
   await new Promise(resolve=>setTimeout(resolve,150));
  }
  assert.equal(ready,true,"server should start and answer HTTP requests"+(lastError?": "+lastError.message:""));

  const root=await request("/");
  assert.equal(root.status,200);
  const rootJson=await root.json();
  assert.equal(rootJson.service,"VIRIFIXO API");
  assert.equal(rootJson.version,"5.6");
  assert.equal(rootJson.configured,false);
  assert.equal(root.headers.get("x-content-type-options"),"nosniff");
  assert.equal(root.headers.get("cache-control"),"no-store");

  const health=await request("/health");
  assert.equal(health.status,503);
  const healthJson=await health.json();
  assert.equal(healthJson.ok,false);
  assert.equal(healthJson.status,"configuration_required");

  const allowedOptions=await request("/api/verify",{method:"OPTIONS",headers:{Origin:"https://ashrafhanfy1988-svg.github.io"}});
  assert.equal(allowedOptions.status,204);
  assert.equal(allowedOptions.headers.get("access-control-allow-origin"),"https://ashrafhanfy1988-svg.github.io");

  const stagingOptions=await request("/api/verify",{method:"OPTIONS",headers:{Origin:"https://virifixo-staging.pages.dev"}});
  assert.equal(stagingOptions.status,204);
  assert.equal(stagingOptions.headers.get("access-control-allow-origin"),"https://virifixo-staging.pages.dev");

  const androidOptions=await request("/api/verify",{method:"OPTIONS",headers:{Origin:"https://localhost"}});
  assert.equal(androidOptions.status,204);
  assert.equal(androidOptions.headers.get("access-control-allow-origin"),"https://localhost");

  const blockedAndroidHttp=await request("/api/verify",{method:"OPTIONS",headers:{Origin:"http://localhost"}});
  assert.equal(blockedAndroidHttp.status,403);

  const blockedOptions=await request("/api/verify",{method:"OPTIONS",headers:{Origin:"https://example.com"}});
  assert.equal(blockedOptions.status,403);
  const blockedSimpleRequest=await request("/",{headers:{Origin:"https://example.com"}});
  assert.equal(blockedSimpleRequest.status,403);

  const malformed=await request("/api/verify",{method:"POST",headers:{"Content-Type":"application/json"},body:'{"type":'}); 
  assert.equal(malformed.status,400);
  assert.match((await malformed.json()).error,/JSON/);

  const oversized=await request("/api/verify",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({type:"video",url:"https://www.youtube.com/watch?v=dQw4w9gXcQ",padding:"x".repeat(12000)})});
  assert.equal(oversized.status,413);
  assert.match((await oversized.json()).error,/10KB/);

  const badType=await request("/api/verify",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({type:"playlist",url:"https://www.youtube.com/watch?v=dQw4w9WgXcQ"})});
  assert.equal(badType.status,400);
  assert.match((await badType.json()).error,/نوع الفحص/);

  const badHost=await request("/api/verify",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({type:"video",url:"https://example.com/watch?v=dQw4w9WgXcQ"})});
  assert.equal(badHost.status,400);
  assert.match((await badHost.json()).error,/روابط YouTube/);

  const legacyHost=await request("/api/verify",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({type:"video",url:"https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ"})});
  assert.equal(legacyHost.status,400);

  const extraShortsPath=await request("/api/verify",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({type:"video",url:"https://www.youtube.com/shorts/dQw4w9WgXcQ/extra"})});
  assert.equal(extraShortsPath.status,400);

  const extraShortLinkPath=await request("/api/verify",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({type:"video",url:"https://youtu.be/dQw4w9WgXcQ/extra"})});
  assert.equal(extraShortLinkPath.status,400);

  const canonicalShortsPath=await request("/api/verify",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({type:"video",url:"https://www.youtube.com/shorts/dQw4w9WgXcQ"})});
  assert.equal(canonicalShortsPath.status,503,"canonical YouTube video paths should pass validation");

  const validUrlWithoutKey=await request("/api/verify",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({type:"video",url:"https://www.youtube.com/watch?v=dQw4w9WgXcQ"})});
  assert.equal(validUrlWithoutKey.status,503);
  assert.match((await validUrlWithoutKey.json()).error,/YOUTUBE_API_KEY/);

  let last;
  for(let i=0;i<23;i++){
   last=await request("/api/verify",{method:"POST",headers:{"Content-Type":"application/json","X-Forwarded-For":"198.51.100."+String(i+1)},body:JSON.stringify({type:"video",url:"https://example.com/watch?v=dQw4w9WgXcQ"})});
   assert.equal(last.status,400,"requests 10-30 should reach validation despite changing spoofed forwarding headers");
  }
  const limited=await request("/api/verify",{method:"POST",headers:{"Content-Type":"application/json","X-Forwarded-For":"203.0.113.250"},body:JSON.stringify({type:"video",url:"https://example.com/watch?v=dQw4w9WgXcQ"})});
  assert.equal(limited.status,429);
  assert.ok(Number(limited.headers.get("retry-after"))>0);
  assert.equal((await limited.json()).ok,false);
 }finally{
  child.kill("SIGTERM");
  await new Promise(resolve=>{if(child.exitCode!==null)return resolve();const timer=setTimeout(()=>{child.kill("SIGKILL");resolve();},2000);child.once("exit",()=>{clearTimeout(timer);resolve();});});
 }
});


test("upstream connection and timeout failures return safe messages",async()=>{
 const port=await freePort();
 const dir=await fs.mkdtemp(path.join(os.tmpdir(),"virifixo-fetch-"));
 const preload=path.join(dir,"mock-fetch.cjs");
 const capturePath=path.join(dir,"upstream-calls.json");
 await fs.writeFile(preload,`
let call=0;
const upstreamCalls=[];
global.fetch=async(url,options)=>{
 upstreamCalls.push({url:String(url),headers:options?.headers||{},redirect:options?.redirect});
 require("node:fs").writeFileSync(process.env.VIRIFIXO_CAPTURE_PATH,JSON.stringify(upstreamCalls));
 call++;
 if(call===1)throw new TypeError("SENSITIVE_UPSTREAM_DETAIL");
 const error=new Error("SENSITIVE_TIMEOUT_DETAIL");
 error.name="TimeoutError";
 throw error;
};
`);
 const child=spawn(process.execPath,["server.js"],{
  cwd:process.cwd(),
  env:{...process.env,PORT:String(port),YOUTUBE_API_KEY:"test-key",NODE_OPTIONS:"--require "+preload,VIRIFIXO_CAPTURE_PATH:capturePath},
  stdio:["ignore","pipe","pipe"]
 });
 let logs="";
 child.stdout.on("data",x=>logs+=x.toString());
 child.stderr.on("data",x=>logs+=x.toString());
 const base="http://127.0.0.1:"+port;
 const request=async()=>fetch(base+"/api/verify",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({type:"video",url:"https://www.youtube.com/watch?v=dQw4w9WgXcQ"})});
 try{
  let ready=false,lastError;
  for(let i=0;i<60;i++){
   if(child.exitCode!==null)throw Error("API process exited early: "+logs);
   try{const r=await fetch(base+"/");if(r.ok){ready=true;break;}}catch(e){lastError=e;}
   await new Promise(resolve=>setTimeout(resolve,150));
  }
  assert.equal(ready,true,"mocked server should start"+(lastError?": "+lastError.message:""));
  const networkFailure=await request();
  assert.equal(networkFailure.status,502);
  const networkBody=await networkFailure.json();
  assert.match(networkBody.error,/تعذر الاتصال/);
  assert.doesNotMatch(networkBody.error,/SENSITIVE/);
  const timeout=await request();
  assert.equal(timeout.status,504);
  const timeoutBody=await timeout.json();
  assert.match(timeoutBody.error,/انتهت مهلة الاتصال/);
  assert.doesNotMatch(timeoutBody.error,/SENSITIVE/);
  assert.doesNotMatch(logs,/test-key|SENSITIVE_UPSTREAM_DETAIL|SENSITIVE_TIMEOUT_DETAIL/,"logs must not expose API keys or raw upstream errors");
  const upstreamCalls=JSON.parse(await fs.readFile(capturePath,"utf8"));
  assert.equal(upstreamCalls.length,2);
  for (const upstream of upstreamCalls) {
   const upstreamUrl = new URL(upstream.url);
   assert.equal(upstreamUrl.searchParams.has("key"),false,"API key must not appear in the URL");
   assert.equal(upstream.headers["X-Goog-Api-Key"],"test-key","API key must be sent in the Google API header");
   assert.equal(upstream.redirect,"error","upstream redirects must be rejected to prevent API-key forwarding");
  }
 }finally{
  child.kill("SIGTERM");
  await new Promise(resolve=>{if(child.exitCode!==null)return resolve();const timer=setTimeout(()=>{child.kill("SIGKILL");resolve();},2000);child.once("exit",()=>{clearTimeout(timer);resolve();});});
  await fs.rm(dir,{recursive:true,force:true});
 }
});


test("frontend keeps the production API default configurable and schedules report expiry",async()=>{
 const html=await fs.readFile(path.join(process.cwd(),"public","index.html"),"utf8");
 assert.ok(html.includes('config.ENVIRONMENT === "staging"'));
 assert.ok(html.includes('const PRODUCTION_HOST = "ashrafhanfy1988-svg.github.io"'));
 assert.ok(html.includes('const hasExplicitEnvironment = Object.prototype.hasOwnProperty.call(config, "ENVIRONMENT")'));
 assert.ok(html.includes('config.ENVIRONMENT === "staging" ||'));
 assert.ok(html.includes('const isProduction = currentHost === PRODUCTION_HOST'));
 assert.ok(html.includes('const isEnvironmentValid = isStaging || isProduction'));
 assert.ok(html.includes('if (!isEnvironmentValid || (isStaging && !API_BASE))'));
 assert.ok(html.includes('Unknown or contradictory environment settings intentionally leave API_BASE empty.'));
 assert.ok(html.includes('stagingUrl.hostname.toLowerCase() !== expectedHost'));
 assert.ok(html.includes('stagingUrl.hostname.toLowerCase() === "virifixo-1.onrender.com"'));
 assert.ok(html.includes("if (!isEnvironmentValid || (isStaging && !API_BASE))"));
 assert.ok(html.includes('configuredApiBase || "https://virifixo-1.onrender.com"'));
 assert.ok(html.includes("youtubeReportExpiryTimer = setTimeout("));
 assert.ok(html.includes("clearTimeout(youtubeReportExpiryTimer)"));
 assert.ok(html.includes('API_BASE.replace(/\\/$/, "")'));
 assert.ok(!html.includes('const API_BASE = "https://virifixo-1.onrender.com";'));
});


test("rate limiter refuses new buckets instead of evicting active client limits",async()=>{
 const source=await fs.readFile(path.join(process.cwd(),"server.js"),"utf8");
 assert.ok(source.includes('if(rateBuckets.size>=MAX_RATE_BUCKETS)'));
 assert.ok(source.includes('if(rateBuckets.size>=MAX_RATE_BUCKETS){'));
 assert.ok(source.includes('return res.status(503).json({ok:false,error:"خدمة الفحص مشغولة مؤقتاً. يرجى المحاولة بعد قليل."})'));
 assert.ok(!source.includes('let oldestIp=null,oldestStart=Infinity'));
});

test("invalid CORS and proxy configuration fail closed at startup",async()=>{
 const cases=[
  {CORS_ALLOWED_ORIGINS:"*",TRUST_PROXY_HOPS:"0"},
  {CORS_ALLOWED_ORIGINS:"https://example.com/path",TRUST_PROXY_HOPS:"0"},
  {CORS_ALLOWED_ORIGINS:"https://example.com",TRUST_PROXY_HOPS:"1.5"}
 ];
 for(const config of cases){
  const child=spawn(process.execPath,["server.js"],{
   cwd:process.cwd(),
   env:{...process.env,PORT:"0",YOUTUBE_API_KEY:"",...config},
   stdio:["ignore","pipe","pipe"]
  });
  let logs="";
  child.stdout.on("data",x=>logs+=x.toString());
  child.stderr.on("data",x=>logs+=x.toString());
  const code=await new Promise(resolve=>{
   const timer=setTimeout(()=>{child.kill("SIGKILL");resolve(null);},3000);
   child.once("exit",value=>{clearTimeout(timer);resolve(value);});
  });
  assert.notEqual(code,null,"invalid configuration must not leave a server running");
  assert.notEqual(code,0,"invalid configuration must exit unsuccessfully");
  assert.match(logs,/CORS_ALLOWED_ORIGINS|TRUST_PROXY_HOPS/);
 }
});


test("CORS errors keep security headers and never reflect an unapproved origin",async()=>{
 const port=await freePort();
 const child=spawn(process.execPath,["server.js"],{
  cwd:process.cwd(),
  env:{...process.env,PORT:String(port),YOUTUBE_API_KEY:"",CORS_ALLOWED_ORIGINS:"https://ashrafhanfy1988-svg.github.io"},
  stdio:["ignore","pipe","pipe"]
 });
 let logs="";
 child.stdout.on("data",x=>logs+=x.toString());
 child.stderr.on("data",x=>logs+=x.toString());
 const base="http://127.0.0.1:"+port;
 try{
  let ready=false;
  for(let i=0;i<60;i++){
   if(child.exitCode!==null)throw Error("API process exited early: "+logs);
   try{const r=await fetch(base+"/");if(r.ok){ready=true;break;}}catch{}
   await new Promise(resolve=>setTimeout(resolve,150));
  }
  assert.equal(ready,true);
  const denied=await fetch(base+"/api/verify",{method:"POST",headers:{Origin:"https://evil.example","Content-Type":"application/json"},body:JSON.stringify({type:"video",url:"https://example.com"})});
  assert.equal(denied.status,403);
  assert.equal(denied.headers.get("access-control-allow-origin"),null);
  assert.equal(denied.headers.get("x-content-type-options"),"nosniff");
  assert.equal(denied.headers.get("x-frame-options"),"DENY");
  assert.equal(denied.headers.get("cache-control"),"no-store");
  const allowed=await fetch(base+"/api/verify",{method:"POST",headers:{Origin:"https://ashrafhanfy1988-svg.github.io","Content-Type":"application/json"},body:JSON.stringify({type:"invalid"})});
  assert.equal(allowed.status,400);
  assert.equal(allowed.headers.get("access-control-allow-origin"),"https://ashrafhanfy1988-svg.github.io");
  assert.equal(allowed.headers.get("cache-control"),"no-store");
 }finally{
  child.kill("SIGTERM");
  await new Promise(resolve=>{if(child.exitCode!==null)return resolve();const timer=setTimeout(()=>{child.kill("SIGKILL");resolve();},2000);child.once("exit",()=>{clearTimeout(timer);resolve();});});
 }
});

test("channel URL validation accepts supported canonical forms and rejects deceptive URLs",async()=>{
 const port=await freePort();
 const child=spawn(process.execPath,["server.js"],{
  cwd:process.cwd(),
  env:{...process.env,PORT:String(port),YOUTUBE_API_KEY:""},
  stdio:["ignore","pipe","pipe"]
 });
 let logs="";
 child.stdout.on("data",x=>logs+=x.toString());
 child.stderr.on("data",x=>logs+=x.toString());
 const base="http://127.0.0.1:"+port;
 const check=async url=>fetch(base+"/api/verify",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({type:"channel",url})});
 try{
  let ready=false;
  for(let i=0;i<60;i++){
   if(child.exitCode!==null)throw Error("API process exited early: "+logs);
   try{const r=await fetch(base+"/");if(r.ok){ready=true;break;}}catch{}
   await new Promise(resolve=>setTimeout(resolve,150));
  }
  assert.equal(ready,true);
  const accepted=[
   "https://www.youtube.com/channel/UC1234567890123456789012",
   "https://www.youtube.com/@valid.handle",
   "https://www.youtube.com/user/legacy_name"
  ];
  for(const url of accepted){
   const response=await check(url);
   assert.equal(response.status,503,"supported channel URL should pass parsing and reach the missing-key guard: "+url);
  }
  const rejected=[
   "https://youtu.be/UC1234567890123456789012",
   "https://www.youtube.com.evil.example/@valid.handle",
   "https://user:pass@www.youtube.com/@valid.handle",
   "https://www.youtube.com:444/@valid.handle",
   "http://www.youtube.com/@valid.handle",
   "https://www.youtube.com/@x"
  ];
  for(const url of rejected){
   const response=await check(url);
   assert.equal(response.status,400,"deceptive or unsupported channel URL must be rejected: "+url);
  }
 }finally{
  child.kill("SIGTERM");
  await new Promise(resolve=>{if(child.exitCode!==null)return resolve();const timer=setTimeout(()=>{child.kill("SIGKILL");resolve();},2000);child.once("exit",()=>{clearTimeout(timer);resolve();});});
 }
});
