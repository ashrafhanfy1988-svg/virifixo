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
  env:{...process.env,PORT:String(port),YOUTUBE_API_KEY:""},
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
 assert.equal(root.headers.get("content-security-policy"),"default-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'");
  assert.equal(root.headers.get("cache-control"),"no-store");
  assert.equal(root.headers.get("permissions-policy"),"camera=(), microphone=(), geolocation=()");
  assert.equal(root.headers.get("strict-transport-security"),null,"HSTS must not be sent over plain HTTP");
  const secureRoot=await request("/",{headers:{"X-Forwarded-Proto":"https"}});
  assert.equal(secureRoot.headers.get("strict-transport-security"),"max-age=31536000");

  const health=await request("/health");
  assert.equal(health.status,503);
  const healthJson=await health.json();
  assert.equal(healthJson.ok,false);
  assert.equal(healthJson.status,"configuration_required");

  const allowedOptions=await request("/api/verify",{method:"OPTIONS",headers:{Origin:"https://ashrafhanfy1988-svg.github.io"}});
  assert.equal(allowedOptions.status,204);
  assert.equal(allowedOptions.headers.get("access-control-allow-origin"),"https://ashrafhanfy1988-svg.github.io");

  const blockedOptions=await request("/api/verify",{method:"OPTIONS",headers:{Origin:"https://example.com"}});
  assert.equal(blockedOptions.status,403);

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

  const duplicateVideoId=await request("/api/verify",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({type:"video",url:"https://www.youtube.com/watch?v=dQw4w9WgXcQ&v=abcdefghijk"})});
  assert.equal(duplicateVideoId.status,400,"duplicate video ID parameters must be rejected as ambiguous");

  for(const url of [
   "https://youtube.com.evil.example/watch?v=dQw4w9WgXcQ",
   "https://youtu.be/dQw4w9WgXcQ/extra",
   "https://www.youtube.com/shorts/dQw4w9WgXcQ/extra"
  ]){
   const rejected=await request("/api/verify",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({type:"video",url})});
   assert.equal(rejected.status,400,"non-canonical or deceptive YouTube URL must be rejected: "+url);
  }

  const validUrlWithoutKey=await request("/api/verify",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({type:"video",url:"https://www.youtube.com/watch?v=dQw4w9WgXcQ"})});
  assert.equal(validUrlWithoutKey.status,503);
  assert.match((await validUrlWithoutKey.json()).error,/YOUTUBE_API_KEY/);

  let last;
  for(let i=0;i<30;i++){
   last=await request("/api/verify",{method:"POST",headers:{"Content-Type":"application/json","X-Forwarded-For":"198.51.100.27"},body:JSON.stringify({type:"video",url:"https://example.com/watch?v=dQw4w9WgXcQ"})});
   assert.equal(last.status,400,"requests 1-30 should reach validation");
  }
  const limited=await request("/api/verify",{method:"POST",headers:{"Content-Type":"application/json","X-Forwarded-For":"198.51.100.27"},body:JSON.stringify({type:"video",url:"https://example.com/watch?v=dQw4w9WgXcQ"})});
  assert.equal(limited.status,429);
  assert.ok(Number(limited.headers.get("retry-after"))>0);
  assert.equal((await limited.json()).ok,false);
 }finally{
  child.kill("SIGTERM");
  await new Promise(resolve=>{if(child.exitCode!==null)return resolve();const timer=setTimeout(()=>{child.kill("SIGKILL");resolve();},2000);child.once("exit",()=>{clearTimeout(timer);resolve();});});
 }
});



test("Staging CORS allows only its explicitly configured origin",async()=>{
 const port=await freePort();
 const child=spawn(process.execPath,["server.js"],{
  cwd:process.cwd(),
  env:{...process.env,PORT:String(port),YOUTUBE_API_KEY:"",VIRIFIXO_ENVIRONMENT:"staging",STAGING_ALLOWED_ORIGIN:"https://staging.example.test"},
  stdio:["ignore","pipe","pipe"]
 });
 let logs="";
 child.stdout.on("data",x=>logs+=x.toString());
 child.stderr.on("data",x=>logs+=x.toString());
 const base="http://127.0.0.1:"+port;
 try{
  let ready=false,lastError;
  for(let i=0;i<60;i++){
   if(child.exitCode!==null)throw Error("Staging API process exited early: "+logs);
   try{const r=await fetch(base+"/");if(r.ok){ready=true;break;}}catch(e){lastError=e;}
   await new Promise(resolve=>setTimeout(resolve,150));
  }
  assert.equal(ready,true,"Staging server should start"+(lastError?": "+lastError.message:""));
  const allowed=await fetch(base+"/api/verify",{method:"OPTIONS",headers:{Origin:"https://staging.example.test"}});
  assert.equal(allowed.status,204);
  assert.equal(allowed.headers.get("access-control-allow-origin"),"https://staging.example.test");
  const production=await fetch(base+"/api/verify",{method:"OPTIONS",headers:{Origin:"https://ashrafhanfy1988-svg.github.io"}});
  assert.equal(production.status,403);
  assert.equal(production.headers.get("access-control-allow-origin"),null);
  const unlisted=await fetch(base+"/api/verify",{method:"OPTIONS",headers:{Origin:"https://attacker.example"}});
  assert.equal(unlisted.status,403);
  assert.equal(unlisted.headers.get("access-control-allow-origin"),null);
 }finally{
  child.kill("SIGTERM");
  await new Promise(resolve=>{if(child.exitCode!==null)return resolve();const timer=setTimeout(()=>{child.kill("SIGKILL");resolve();},2000);child.once("exit",()=>{clearTimeout(timer);resolve();});});
 }
});

test("Staging CORS fails closed when no Staging origin is configured",async()=>{
 const port=await freePort();
 const child=spawn(process.execPath,["server.js"],{
  cwd:process.cwd(),
  env:{...process.env,PORT:String(port),YOUTUBE_API_KEY:"",VIRIFIXO_ENVIRONMENT:"staging",STAGING_ALLOWED_ORIGIN:""},
  stdio:["ignore","pipe","pipe"]
 });
 try{
  let ready=false;
  for(let i=0;i<60;i++){
   if(child.exitCode!==null)throw Error("Staging API process exited before readiness");
   try{const r=await fetch("http://127.0.0.1:"+port+"/");if(r.ok){ready=true;break;}}catch{}
   await new Promise(resolve=>setTimeout(resolve,150));
  }
  assert.equal(ready,true);
  const blocked=await fetch("http://127.0.0.1:"+port+"/api/verify",{method:"OPTIONS",headers:{Origin:"https://staging.example.test"}});
  assert.equal(blocked.status,403);
  assert.equal(blocked.headers.get("access-control-allow-origin"),null);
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
 upstreamCalls.push({url:String(url),headers:options?.headers||{},redirect:options?.redirect||"follow"});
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
  const upstreamCalls=JSON.parse(await fs.readFile(capturePath,"utf8"));
  assert.equal(upstreamCalls.length,2);
  for (const upstream of upstreamCalls) {
   const upstreamUrl = new URL(upstream.url);
   assert.equal(upstreamUrl.searchParams.has("key"),false,"API key must not appear in the URL");
   assert.equal(upstream.headers["X-Goog-Api-Key"],"test-key","API key must be sent in the Google API header");
   assert.equal(upstream.redirect,"error","API requests must reject unexpected upstream redirects");
  }
 }finally{
  child.kill("SIGTERM");
  await new Promise(resolve=>{if(child.exitCode!==null)return resolve();const timer=setTimeout(()=>{child.kill("SIGKILL");resolve();},2000);child.once("exit",()=>{clearTimeout(timer);resolve();});});
  await fs.rm(dir,{recursive:true,force:true});
 }
});


test("invalid proxy-hop and rate-bucket configuration fails closed at startup",async()=>{
 for(const config of [
  {TRUST_PROXY_HOPS:"1.5"},
  {TRUST_PROXY_HOPS:"11"},
  {VIRIFIXO_RATE_MAX_BUCKETS:"0"},
  {VIRIFIXO_RATE_MAX_BUCKETS:"10001"},
  {VIRIFIXO_RATE_MAX_BUCKETS:"not-a-number"}
 ]){
  const port=await freePort();
  const child=spawn(process.execPath,["server.js"],{
   cwd:process.cwd(),
   env:{...process.env,PORT:String(port),YOUTUBE_API_KEY:"",...config},
   stdio:["ignore","pipe","pipe"]
  });
  let logs="";
  child.stdout.on("data",x=>logs+=x.toString());
  child.stderr.on("data",x=>logs+=x.toString());
  await new Promise(resolve=>{
   if(child.exitCode!==null)return resolve();
   child.once("exit",resolve);
   setTimeout(()=>{child.kill("SIGKILL");resolve();},2000);
  });
  assert.notEqual(child.exitCode,0,"invalid security configuration must stop startup");
  assert.match(logs,/TRUST_PROXY_HOPS|VIRIFIXO_RATE_MAX_BUCKETS/);
 }
});

test("YouTube thumbnails are restricted to trusted HTTPS image hosts",async()=>{
 const app=await fs.readFile(path.join(process.cwd(),"public","app.js"),"utf8");
 const html=await fs.readFile(path.join(process.cwd(),"public","index.html"),"utf8");
 assert.ok(app.includes("function safeThumbnailUrl(value)"));
 assert.ok(app.includes('"i.ytimg.com"') && app.includes('"yt3.ggpht.com"') && app.includes('"yt3.googleusercontent.com"'));
 assert.ok(app.includes('url.protocol !== "https:" || !trustedHost || url.username || url.password || url.port'));
 assert.ok(app.includes("const safeThumbnail = safeThumbnailUrl(thumbnailUrl);"));
 assert.ok(html.includes("img-src 'self' data: blob: https://i.ytimg.com https://yt3.ggpht.com https://yt3.googleusercontent.com https://developers.google.com;"));
 assert.ok(!html.includes("img-src 'self' data: blob: https:;"));
});

test("staging frontend fails closed and cannot target the production API",async()=>{
 const app=await fs.readFile(path.join(process.cwd(),"public","app.js"),"utf8");
 assert.ok(app.includes('window.VIRIFIXO_CONFIG?.ENVIRONMENT === "staging"'));
 assert.ok(app.includes('const API_BASE = IS_STAGING'));
 assert.ok(app.includes('endpoint.hostname.toLowerCase() === "virifixo-1.onrender.com"'));
 assert.ok(app.includes('endpoint.protocol !== "https:"'));
 assert.ok(app.includes("const verificationEndpoint = getVerificationEndpoint();"));
 assert.ok(app.includes("if (!verificationEndpoint)"));
 assert.ok(app.includes("No request was sent."));
 assert.ok(app.includes("fetch(verificationEndpoint,"));
 assert.ok(!app.includes('window.VIRIFIXO_CONFIG?.API_BASE || "https://virifixo-1.onrender.com"'));
});

test("frontend decodes text entities without parsing HTML and rejects unsafe API bases",async()=>{
 const app=await fs.readFile(path.join(process.cwd(),"public","app.js"),"utf8");
 assert.ok(app.includes("const named = {amp:"));
 assert.ok(app.includes("ExifReader.load(file, {expanded:true, includeOffsets:true, length:\"auto\"})"));
 const exifSection=app.slice(app.indexOf("async function analyzeExif"),app.indexOf("// إنشاء تقرير مستقل"));
 assert.ok(exifSection.includes("span.textContent ="));
 assert.ok(!exifSection.includes(".innerHTML"));
 assert.ok(!app.includes("decoder.innerHTML = text"));
 assert.ok(app.includes('endpoint.protocol !== "https:"'));
 assert.ok(app.includes("endpoint.username"));
 assert.ok(app.includes("endpoint.password"));
 assert.ok(app.includes("endpoint.search"));
 assert.ok(app.includes("endpoint.hash"));
 assert.ok(app.includes('endpoint.hostname.toLowerCase() === "virifixo-1.onrender.com"'));
});

test("production API default remains configurable and report expiry is preserved",async()=>{
 const app=await fs.readFile(path.join(process.cwd(),"public","app.js"),"utf8");
 assert.ok(app.includes('(CONFIGURED_API_BASE || "https://virifixo-1.onrender.com")'));
 assert.ok(app.includes("youtubeReportExpiryTimer = setTimeout("));
 assert.ok(app.includes("clearTimeout(youtubeReportExpiryTimer)"));
 assert.ok(app.includes('return endpoint.href.replace(/\\/$/, "") + "/api/verify";'));
});


test("rate limiter preserves active buckets when its bounded store is full",async()=>{
 const port=await freePort();
 const child=spawn(process.execPath,["server.js"],{
  cwd:process.cwd(),
  env:{...process.env,PORT:String(port),YOUTUBE_API_KEY:"",VIRIFIXO_RATE_MAX_BUCKETS:"2"},
  stdio:["ignore","pipe","pipe"]
 });
 let logs="";
 child.stdout.on("data",x=>logs+=x.toString());
 child.stderr.on("data",x=>logs+=x.toString());
 const base="http://127.0.0.1:"+port;
 const post=ip=>fetch(base+"/api/verify",{method:"POST",headers:{"Content-Type":"application/json","X-Forwarded-For":ip},body:JSON.stringify({type:"video",url:"https://example.com/watch?v=dQw4w9WgXcQ"})});
 try{
  let ready=false,lastError;
  for(let i=0;i<60;i++){
   if(child.exitCode!==null)throw Error("API process exited early: "+logs);
   try{const r=await fetch(base+"/");if(r.ok){ready=true;break;}}catch(e){lastError=e;}
   await new Promise(resolve=>setTimeout(resolve,150));
  }
  assert.equal(ready,true,"server should start"+(lastError?": "+lastError.message:""));
  assert.equal((await post("198.51.100.1")).status,400);
  assert.equal((await post("198.51.100.2")).status,400);
  const saturated=await post("198.51.100.3");
  assert.equal(saturated.status,429,"a new IP must be rejected when all active buckets are occupied");
  assert.ok(Number(saturated.headers.get("retry-after"))>0);
  assert.equal((await post("198.51.100.1")).status,400,"an existing active bucket must not be evicted to admit a new IP");
 }finally{
  child.kill("SIGTERM");
  await new Promise(resolve=>{if(child.exitCode!==null)return resolve();const timer=setTimeout(()=>{child.kill("SIGKILL");resolve();},2000);child.once("exit",()=>{clearTimeout(timer);resolve();});});
 }
});


test("ExifReader is self-hosted at a patched, versioned release with its license retained",async()=>{
 const html=await fs.readFile(path.join(process.cwd(),"public","index.html"),"utf8");
 const asset=path.join(process.cwd(),"public","vendor","exif-reader-4.57.0.js");
 const license=path.join(process.cwd(),"public","vendor","EXIFREADER-LICENSE-MPL-2.0.txt");
 assert.ok(html.includes('src="vendor/exif-reader-4.57.0.js"'));
 assert.ok(!html.includes("cdn.jsdelivr.net/npm/exifreader@4.25.0"));
 assert.ok((await fs.stat(asset)).size>100000);
 assert.match(await fs.readFile(license,"utf8"),/Mozilla Public License Version 2\.0/);
});


test("frontend application script is external and constrained by a baseline CSP",async()=>{
 const html=await fs.readFile(path.join(process.cwd(),"public","index.html"),"utf8");
 const app=await fs.readFile(path.join(process.cwd(),"public","app.js"),"utf8");
 const css=await fs.readFile(path.join(process.cwd(),"public","styles.css"),"utf8");
 assert.ok(html.includes('http-equiv="Content-Security-Policy"'));
 assert.ok(html.includes("default-src 'self'"));
 assert.ok(html.includes("script-src 'self'"));
 assert.ok(html.includes("style-src 'self';"));
 assert.ok(html.includes('rel="stylesheet" href="styles.css"'));
 assert.ok(!html.includes("<style"),"styles must be external under the strict CSP");
 assert.ok(!/\sstyle\s*=/.test(html),"style attributes must not bypass the CSP");
 assert.ok(html.includes("img-src 'self' data: blob: https://i.ytimg.com https://yt3.ggpht.com https://yt3.googleusercontent.com"));
 assert.ok(html.includes("media-src 'self' blob:"));
 assert.ok(html.includes("font-src 'self' data:"));
 assert.ok(html.includes("connect-src 'self' https://virifixo-1.onrender.com https://*.onrender.com"));
 assert.ok(html.includes("frame-src 'none'"));
 assert.ok(html.includes("object-src 'none'"));
 assert.ok(html.includes('src="app.js"'));
 assert.ok(!html.includes("<script>"),"no inline script element should remain");
 assert.ok(!/\son(?:click|load|error|mouseover|submit)\s*=/i.test(html));
 assert.ok(app.includes('const $ = id => document.getElementById(id);'));
 assert.ok(app.length>20000);
 const popupStart=app.indexOf("function openVerificationReport");
 const popupEnd=app.indexOf('$("viewReport").addEventListener',popupStart);
 assert.ok(popupStart>=0 && popupEnd>popupStart);
 const popup=app.slice(popupStart,popupEnd);
 assert.ok(popup.includes("previewWindow.opener = null"));
 assert.ok(popup.includes("script-src 'none'"));
});


test("self-hosted ExifReader bundle loads and exposes its expected browser API",async()=>{
 const asset=path.join(process.cwd(),"public","vendor","exif-reader-4.57.0.js");
 const reader=require(asset);
 assert.equal(typeof reader.load,"function");
 assert.equal(typeof reader.loadView,"function");
});


test("ExifReader safely accepts a valid PNG without EXIF metadata",async()=>{
 const reader=require(path.join(process.cwd(),"public","vendor","exif-reader-4.57.0.js"));
 const png=Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/pWQAAAAASUVORK5CYII=","base64");
 const file=new File([png],"virifixo-no-exif.png",{type:"image/png"});
 const tags=await reader.load(file,{expanded:true,includeOffsets:true,length:"auto"});
 assert.ok(tags && typeof tags==="object");
 assert.equal(tags.exif?.ImageDescription,undefined);
 assert.equal(tags.exif?.Make,undefined);
});

test("ExifReader rejects an unsupported corrupt image payload without hanging",async()=>{
 const reader=require(path.join(process.cwd(),"public","vendor","exif-reader-4.57.0.js"));
 const file=new File([Buffer.from("this is not an image")],"virifixo-corrupt.bin",{type:"application/octet-stream"});
 await assert.rejects(()=>reader.load(file,{expanded:true,includeOffsets:true,length:"auto"}));
});

test("local image and video processing do not transmit media files to a server",async()=>{
 const app=await fs.readFile(path.join(process.cwd(),"public","app.js"),"utf8");
 const start=app.indexOf("// تحليل الملفات المحلية");
 const end=app.indexOf("// بدء فحص جديد",start);
 assert.ok(start>=0 && end>start);
 const localMedia=app.slice(start,end);
 for(const forbidden of ["fetch(","XMLHttpRequest","sendBeacon(","new FormData(","FormData("]){
  assert.ok(!localMedia.includes(forbidden),"local media processing must not call "+forbidden);
 }
 assert.ok(localMedia.includes("URL.createObjectURL(file)"));
 assert.ok(localMedia.includes("ExifReader.load(file"));
 assert.ok(localMedia.includes("videoPreview"));
 assert.ok(localMedia.includes("canvas.toDataURL"));
});

test("local media selection clears stale state and ignores late events from prior files",async()=>{
 const app=(await fs.readFile(path.join(process.cwd(),"public","app.js"),"utf8"));
 const start=app.indexOf('$("file").addEventListener("change"');
 const end=app.indexOf("// تحليل EXIF",start);
 assert.ok(start>=0 && end>start);
 const handler=app.slice(start,end);
 assert.ok(handler.includes("URL.revokeObjectURL(currentFileURL)"));
 assert.ok(handler.includes("currentFileURL = null"));
 assert.ok(handler.includes('$("frameSection").classList.add("hidden")'));
 assert.ok(handler.includes('$("exifInfo").textContent = "No file selected for analysis.'));

 assert.ok(handler.includes('imagePreview.onload = null'));
 assert.ok(handler.includes('videoPreview.onloadedmetadata = null'));
 assert.ok(handler.includes("if (currentFileURL !== fileURL) return"));
 assert.ok(handler.includes("video.onerror = () =>"));
 assert.ok(handler.includes('$("imagePreview").onerror = () =>'));
});

test("video frame canvas dimensions are bounded in both orientations",async()=>{
 const app=await fs.readFile(path.join(process.cwd(),"public","app.js"),"utf8");
 const start=app.indexOf('const canvas = document.createElement("canvas");',app.indexOf('$("captureFrames").addEventListener'));
 const end=app.indexOf("const context = canvas.getContext",start);
 assert.ok(start>=0 && end>start);
 const sizing=app.slice(start,end);
 assert.ok(sizing.includes("const maxDimension = 480;"));
 assert.ok(sizing.includes("maxDimension / video.videoWidth"));
 assert.ok(sizing.includes("maxDimension / video.videoHeight"));
 assert.ok(sizing.includes("Math.min("));
 assert.ok(sizing.includes("canvas.width = Math.max(1, Math.round(video.videoWidth * ratio));"));
 assert.ok(sizing.includes("canvas.height = Math.max(1, Math.round(video.videoHeight * ratio));"));
});

test("video frame extraction guards stale selections, invalid media and partial failures",async()=>{
 const app=await fs.readFile(path.join(process.cwd(),"public","app.js"),"utf8");
 const start=app.indexOf('$("captureFrames").addEventListener("click"');
 const end=app.indexOf("// طباعة تقرير الصورة",start);
 assert.ok(start>=0 && end>start);
 const capture=app.slice(start,end);
 assert.ok(capture.includes("const extractionToken = ++frameExtractionToken"));
 assert.ok(capture.includes("currentFileURL === fileURL"));
 assert.ok(capture.includes("video.readyState < HTMLMediaElement.HAVE_CURRENT_DATA"));
 assert.ok(capture.includes("!video.videoWidth || !video.videoHeight"));
 assert.ok(capture.includes("video.addEventListener(\"seeked\", done)"));
 assert.ok(capture.includes("Frame extraction timed out"));
 assert.ok(capture.includes("context.drawImage(video"));
 assert.ok(capture.includes("canvas.toDataURL(\"image/jpeg\", 0.85)"));
 assert.ok(capture.includes('$("frames").replaceChildren()'));
 assert.ok(capture.includes("video.currentTime = originalTime"));
 assert.ok(capture.includes("if (selectionIsCurrent())"));
 const changeStart=app.indexOf('$("file").addEventListener("change"');
 const changeEnd=app.indexOf("// تحليل EXIF",changeStart);
 const change=app.slice(changeStart,changeEnd);
 assert.ok(change.includes("frameExtractionToken++"),"changing files invalidates any pending extraction");
});

test("ExifReader extracts known EXIF fields from a real JPEG fixture",async()=>{
 const reader=require(path.join(process.cwd(),"public","vendor","exif-reader-4.57.0.js"));
 const fixture=Buffer.from("/9j/4AAQSkZJRgABAQAAAQABAAD/4QDoRXhpZgAATU0AKgAAAAgABgEOAAIAAAAdAAAAVgEPAAIAAAAVAAAAdAEQAAIAAAAMAAAAigExAAIAAAAhAAAAlgEyAAIAAAAUAAAAuJADAAIAAAAUAAAAzAAAAAA8aW1nIHNyYz14IG9uZXJyb3I9YWxlcnQoMSk+AABWSVJJRklYTyBUZXN0IENhbWVyYQAAVkZYLVRFU1QtMDEAVklSSUZJWE8gRVhJRiBSZWdyZXNzaW9uIEZpeHR1cmUAADIwMjY6MTI6MDggMTI6MDA6MDAAMjAyNjoxMjowOCAxMTo1OTo1OAD/2wBDAAUDBAQEAwUEBAQFBQUGBwwIBwcHBw8LCwkMEQ8SEhEPERETFhwXExQaFRERGCEYGh0dHx8fExciJCIeJBweHx7/2wBDAQUFBQcGBw4ICA4eFBEUHh4eHh4eHh4eHh4eHh4eHh4eHh4eHh4eHh4eHh4eHh4eHh4eHh4eHh4eHh4eHh7/wAARCAAYACADASIAAhEBAxEB/8QAHwAAAQUBAQEBAQEAAAAAAAAAAAECAwQFBgcICQoL/8QAtRAAAgEDAwIEAwUFBAQAAAF9AQIDAAQRBRIhMUEGE1FhByJxFDKBkaEII0KxwRVS0fAkM2JyggkKFhcYGRolJicoKSo0NTY3ODk6Q0RFRkdISUpTVFVWVVhZWVpjZGVmZ2hpanN0dXZ3eHl6goOEhYaHiImKkpOUlZaXmJmaoqOkpaanqKmqsrO0tba3uLm6wsPExcbHyMnK0tPU1dbX2Nna4uPk5eb6Onq8vP09fb3+Pn6/9oADAMBAAIRAxEAPwDHooor6s+aCiiigAooooAKKKKAP//Z","base64");
 const file=new File([fixture],"virifixo-exif-fixture.jpg",{type:"image/jpeg"});
 const tags=await reader.load(file,{expanded:true,includeOffsets:true,length:"auto"});
 assert.equal(tags.exif.ImageDescription.description,"<img src=x onerror=alert(1)>");
 assert.equal(tags.exif.Make.description,"VIRIFIXO Test Camera");
 assert.equal(tags.exif.Model.description,"VFX-TEST-01");
 assert.equal(tags.exif.DateTimeOriginal.description,"2026:12:08 11:59:58");
 assert.equal(tags.exif.Software.description,"VIRIFIXO EXIF Regression Fixture");
});


test("image EXIF analysis and report generation reject stale file selections",async()=>{
 const app=await fs.readFile(path.join(process.cwd(),"public","app.js"),"utf8");
 const exif=app.slice(app.indexOf("async function analyzeExif"),app.indexOf("// إنشاء تقرير مستقل"));
 const report=app.slice(app.indexOf("function buildImageVerificationReport"),app.indexOf("// زر بدء تحليل الصورة يدوياً"));
 const handler=app.slice(app.indexOf('$("analyzeImage").addEventListener'),app.indexOf("// استخراج إطارات الفيديو"));
 assert.ok(app.includes("let imageAnalysisToken = 0;"));
 assert.ok(app.includes("imageAnalysisToken++;"),"selecting/resetting a file invalidates pending image analysis");
 assert.ok(exif.includes("analysisToken === imageAnalysisToken"));
 assert.ok(exif.includes("selectedImageFile === file && currentFileURL === fileURL"));
 assert.ok(exif.includes("if (!selectionIsCurrent()) return false;"),"late EXIF results must not populate a different selection");
 assert.ok(report.includes("selectedImageFile !== file || currentFileURL !== fileURL"));
 assert.ok(report.includes("image.src = fileURL;"),"report preview must use the exact selected file URL");
 assert.ok(handler.includes("const file = selectedImageFile;"));
 assert.ok(handler.includes("const analysisToken = ++imageAnalysisToken;"));
 assert.ok(handler.includes("if (analysisToken !== imageAnalysisToken || selectedImageFile !== file || currentFileURL !== fileURL) return;"));
 assert.ok(handler.includes("if (analysisToken === imageAnalysisToken && selectedImageFile === file && currentFileURL === fileURL)"));
});


test("local video reports require five current frames and render report data as text",async()=>{
 const app=await fs.readFile(path.join(process.cwd(),"public","app.js"),"utf8");
 const html=await fs.readFile(path.join(process.cwd(),"public","index.html"),"utf8");
 const report=app.slice(app.indexOf("function buildVideoVerificationReport"),app.indexOf("// Print only the completed local video report"));
 const extraction=app.slice(app.indexOf('$("captureFrames").addEventListener'),app.indexOf("// Build a local video report"));
 const reset=app.slice(app.indexOf('$("reset").addEventListener'),app.indexOf('window.addEventListener("pagehide"'));
 assert.ok(app.includes("let extractedFrameTimes = [];"));
 assert.ok(extraction.includes("extractedFrameTimes.push(time);"));
 assert.ok(extraction.includes("buildVideoVerificationReport(fileURL);"));
 assert.ok(report.includes("currentFileURL !== fileURL"));
 assert.ok(report.includes('extractedFrames.length !== 5 || extractedFrameTimes.length !== 5'));
 assert.ok(report.includes('file.type.startsWith("video/")'));
 assert.ok(report.includes("video.duration") && report.includes("video.videoWidth") && report.includes("video.videoHeight"));
 assert.ok(report.includes("span.textContent = String(value);"),"metadata must be inserted as text, not parsed HTML");
 assert.ok(report.includes("image.src = source;") && report.includes("extractedFrameTimes[index].toFixed(2)"));
 assert.ok(reset.includes('setVisible($("videoResult"), false);'));
 assert.ok(reset.includes("extractedFrames = [];") && reset.includes("extractedFrameTimes = [];"));
 assert.ok(html.includes('id="videoResult"') && html.includes('id="videoReportFrames"'));
 assert.ok(html.includes('id="printVideoReport"') && html.includes('id="saveVideoPdf"'));
 const css=await fs.readFile(path.join(process.cwd(),"public","styles.css"),"utf8");
 assert.ok(css.includes("body.print-video-report .container > :not(#videoResult)"));
});

test("GitHub Actions are pinned to immutable verified commit SHAs with read-only permissions",async()=>{
 const workflow=await fs.readFile(path.join(process.cwd(),".github","workflows","isolated-api-checks.yml"),"utf8");
 assert.match(workflow,/^permissions:\n  contents: read$/m);
 assert.match(workflow,/^    permissions:\n      contents: read$/m);
 assert.match(workflow,/uses: actions\/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1 # v7\.0\.1/);
 assert.match(workflow,/uses: actions\/setup-node@949feb2413d6458794dcd2491c4babbbce0c15c1 # v7\.1\.0/);
 assert.match(workflow,/uses: actions\/upload-artifact@bbbca2ddaa5d8feaa63e36b76fdaad77386f024f # v7\.0\.0/);
 assert.match(workflow,/persist-credentials: false/);
 assert.doesNotMatch(workflow,/uses: actions\/[a-z-]+@v\d+(?:\.\d+)?(?:\s|$)/);
});


test("frontend uses a same-origin stylesheet and class-based visibility under strict CSP",async()=>{
 const html=await fs.readFile(path.join(process.cwd(),"public","index.html"),"utf8");
 const css=await fs.readFile(path.join(process.cwd(),"public","styles.css"),"utf8");
 const app=await fs.readFile(path.join(process.cwd(),"public","app.js"),"utf8");
 assert.match(html,/style-src 'self';/);
 assert.doesNotMatch(html,/style-src[^"]*unsafe-inline/);
 assert.match(html,/<link rel="stylesheet" href="styles\.css">/);
 assert.doesNotMatch(html,/<style\b/i);
 assert.doesNotMatch(html,/\sstyle\s*=/i);
 assert.match(css,/\.result\.is-visible\s*\{\s*display:\s*block;/);
 assert.match(css,/\.preview\.is-visible\s*\{\s*display:\s*block;\s*\}/);
 assert.match(app,/function setVisible\(element, visible\)/);
 assert.match(app,/function isVisible\(element\)/);
 assert.doesNotMatch(app,/\.style\.display/);
});


test("all secondary public pages use same-origin CSS and strict CSP without inline styles",async()=>{
 const pages=["privacy-policy","terms-of-service","review-guide"];
 for(const page of pages){
  const html=await fs.readFile(path.join(process.cwd(),"public",page+".html"),"utf8");
  const css=await fs.readFile(path.join(process.cwd(),"public",page+".css"),"utf8");
  assert.match(html,/Content-Security-Policy/);
  assert.match(html,/style-src 'self'/);
  assert.match(html,new RegExp('<link rel="stylesheet" href="'+page+'\\.css">'));
  assert.doesNotMatch(html,/<style\\b/i);
  assert.doesNotMatch(html,/\\sstyle\\s*=/i);
  assert.ok(css.length>100,"external page stylesheet should contain the page styles");
 }
});


test("YouTube API fields are displayed as returned without derived duration or completeness metrics",async()=>{
 const server=await fs.readFile(path.join(process.cwd(),"server.js"),"utf8");
 const app=await fs.readFile(path.join(process.cwd(),"public","app.js"),"utf8");
 assert.match(server,/duration:val\(x\.contentDetails\?\.duration\)/);
 assert.doesNotMatch(server,/durationSeconds|const duration=m\?/);
 assert.match(app,/Video Duration \(YouTube ISO 8601\)/);
 assert.match(app,/firstAvailable\(stats\.duration, data\.duration\)/);
 assert.doesNotMatch(app,/durationSeconds|extractedCoreCount|coreFields\.filter/);
 assert.match(app,/Verification request completed\. Review the values returned by YouTube/);
});


test("YouTube API component uses linked official branding with a disclosed exact image origin",async()=>{
 const html=await fs.readFile(path.join(process.cwd(),"public","index.html"),"utf8");
 const privacy=await fs.readFile(path.join(process.cwd(),"public","privacy-policy.html"),"utf8");
 assert.match(html,/img-src[^"]*https:\/\/developers\.google\.com/);
 assert.match(html,/<a class="youtube-brand-link" href="https:\/\/www\.youtube\.com\/"[^>]*><img src="https:\/\/developers\.google\.com\/youtube\/images\/YouTube_logo_standard_white\.png" alt="YouTube"/);
 assert.match(html,/id="workspace"/);
 assert.match(privacy,/YouTube attribution logo displayed beside the YouTube verification feature is loaded from Google Developers/);
 assert.match(privacy,/شعار الإسناد الخاص بـ YouTube/);
});


test("VIRIFIXO Terms explicitly bind YouTube API feature use to YouTube Terms of Service",async()=>{
 const terms=await fs.readFile(path.join(process.cwd(),"public","terms-of-service.html"),"utf8");
 assert.match(terms,/By using the YouTube API-powered verification feature in VIRIFIXO, you agree to be bound by the <a href="https:\/\/www\.youtube\.com\/t\/terms"/);
 assert.match(terms,/باستخدام ميزة الفحص المعتمدة على YouTube API في VIRIFIXO/);
 assert.match(terms,/https:\/\/www\.youtube\.com\/t\/terms/);
});


test("YouTube API requests require active privacy and terms consent in the UI",async()=>{
 const html=await fs.readFile(path.join(process.cwd(),"public","index.html"),"utf8");
 const app=await fs.readFile(path.join(process.cwd(),"public","app.js"),"utf8");
 const handler=app.slice(app.indexOf('$("verify").addEventListener'),app.indexOf("const verificationEndpoint",app.indexOf('$("verify").addEventListener')));
 assert.match(html,/<input id="policyConsent" type="checkbox"/);
 assert.match(html,/href="privacy-policy\.html"/);
 assert.match(html,/href="terms-of-service\.html"/);
 assert.match(html,/href="https:\/\/www\.youtube\.com\/t\/terms"/);
 assert.match(handler,/if \(!\$\("policyConsent"\)\.checked\)/);
});


test("unavailable YouTube video results use a neutral machine-readable state",async()=>{
 const server=await fs.readFile(path.join(process.cwd(),"server.js"),"utf8");
 const app=await fs.readFile(path.join(process.cwd(),"public","app.js"),"utf8");
 assert.match(server,/e\.code="video_unavailable"/);
 assert.match(server,/لم يُرجع YouTube Data API سجلاً عاماً متاحاً لهذا الفيديو/);
 assert.match(server,/json\(\{ok:false,error:safeMessage,code:safeCode\}\)/);
 assert.match(app,/data\.code === "video_unavailable" && !channel/);
 assert.match(app,/this result cannot distinguish the cause and is not evidence that the video is fake/);
 assert.match(app,/لا تُعد دليلاً على أن الفيديو مزيف/);
});


test("unavailable YouTube channel lookups use a neutral machine-readable state",async()=>{
 const server=await fs.readFile(path.join(process.cwd(),"server.js"),"utf8");
 const app=await fs.readFile(path.join(process.cwd(),"public","app.js"),"utf8");
 assert.match(server,/e\.code="channel_unavailable"/);
 assert.match(server,/لم يُرجع YouTube Data API سجلاً عاماً مطابقاً للقناة/);
 assert.match(app,/data\.code === "channel_unavailable" && channel/);
 assert.match(app,/not evidence of impersonation or wrongdoing/);
 assert.match(app,/كما أنها لا تثبت انتحالاً أو مخالفة/);
});
