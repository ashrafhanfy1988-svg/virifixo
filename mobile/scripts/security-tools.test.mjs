import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
const require=createRequire(import.meta.url);
const __dirname=path.dirname(fileURLToPath(import.meta.url));
const root=path.join(__dirname,"../www");
const analyzer=require("../www/safelink-analyzer.js");
const qr=require("../www/qr-shield.js");
const image=require("../www/qr-image.js");
test("SafeLink runs locally and rejects malformed, credential-bearing, non-web, and private URLs",()=>{
 for(const value of ["not a url","javascript:alert(1)","https://user:pass@example.com/","http://127.0.0.1/","http://192.168.1.2/","http://10.0.0.2/"])assert.throws(()=>analyzer.analyze(value));
 for(const value of ["http://printer.local/","https://example.test/","https://example.invalid/","https://example.onion/","https://example.arpa/"])assert.throws(()=>analyzer.analyze(value));
 assert.equal(analyzer.isPrivateHost("172.16.0.1"),true);
 assert.equal(analyzer.isPrivateHost("172.32.0.1"),false);
 assert.equal(analyzer.isPrivateHost("169.254.169.254"),true);
 assert.equal(analyzer.isPrivateHost("192.88.99.1"),true);
 assert.equal(analyzer.isPrivateHost("::1"),true);
 assert.equal(analyzer.isPrivateHost("fc00::1"),true);
 assert.equal(analyzer.isPrivateHost("::ffff:127.0.0.1"),true);
});
test("SafeLink flags protocol-mismatched web ports", () => {
 const httpsOn80=analyzer.analyze("https://example.com:80/path");
 const httpOn443=analyzer.analyze("http://example.com:443/path");
 assert.ok(httpsOn80.flags.some(flag=>flag.code==="UNCOMMON_PORT"));
 assert.ok(httpOn443.flags.some(flag=>flag.code==="UNCOMMON_PORT"));
});

test("SafeLink returns limited indicators for risky-looking URL text without contacting the destination",()=>{
 const result=analyzer.analyze("http://paypa1.example.com/login");
 assert.equal(result.ok,true);assert.equal(result.verdict,"REVIEW");
 assert.ok(result.flags.some(flag=>flag.code==="HTTP_NOT_ENCRYPTED"));
 assert.ok(result.flags.some(flag=>flag.code==="SENSITIVE_LANGUAGE"));
 assert.equal(result.hostname,"paypa1.example.com");
 assert.ok(result.limitations.some(item=>item.includes("not sent")));
 const redirect=analyzer.analyze("https://example.com/go?next=https%3A%2F%2Fother.example%2Flogin");
 assert.ok(redirect.flags.some(flag=>flag.code==="EXTERNAL_REDIRECT_PARAMETER"));
 const nestedPrivate=analyzer.analyze("https://example.com/go?next=https%253A%252F%252F127.0.0.1%252F");
 assert.ok(nestedPrivate.flags.some(flag=>flag.code==="PRIVATE_REDIRECT_DESTINATION"));
 assert.ok(nestedPrivate.flags.some(flag=>flag.code==="EXTERNAL_REDIRECT_PARAMETER"));
});
test("SafeLink output never echoes query secrets and rejects oversized input",()=>{
 const result=analyzer.analyze("https://example.com/path?token=secret-value#session=another-secret");
 assert.equal(JSON.stringify(result).includes("secret-value"),false);
 assert.equal(JSON.stringify(result).includes("another-secret"),false);
 assert.throws(()=>analyzer.analyze("https://example.com/"+"a".repeat(2050)));
});
test("SafeLink UI is local-only and contains no transmission or consent path",()=>{
 const html=fs.readFileSync(path.join(root,"index.html"),"utf8");
 const js=fs.readFileSync(path.join(root,"security-tools.js"),"utf8");
 assert.match(html,/src="safelink-analyzer\.js"/);
 assert.doesNotMatch(html,/safeLinkConsent|safelink-privacy\.js/);
 assert.match(js,/VIRIFIXOSafeLinkAnalyzer/);
 assert.doesNotMatch(js,/fetch\(|XMLHttpRequest|sendBeacon|WebSocket/);
 assert.match(js,/No URL was sent/);
});
test("QR Shield analyzes text locally without opening links or network APIs",()=>{
 const result=qr.analyzePayload("https://paypa1.example.com/login");
 assert.equal(result.verdict,"HIGH_RISK");
 for (const host of ["paypa1-login.com", "g00gle-account.com", "micr0soft-support.com"]) {
  assert.equal(qr.analyzePayload("https://" + host + "/").verdict, "HIGH_RISK", host + " should flag a segmented brand look-alike");
 }
 const js=fs.readFileSync(path.join(root,"security-tools.js"),"utf8");
 assert.doesNotMatch(js,/window\.open|location\.href|window\.location|XMLHttpRequest|sendBeacon|WebSocket|fetch\(/);
});
test("QR Shield blocks non-public IPv4 and IPv6 destinations but does not block ordinary public IPs", () => {
  const blocked = [
    "0.0.0.1", "10.0.0.1", "100.64.0.1", "100.127.255.254",
    "127.0.0.1", "169.254.169.254", "172.16.0.1", "172.31.255.254",
    "192.0.2.1", "192.88.99.1", "192.168.1.1", "198.18.0.1", "198.51.100.2",
    "203.0.113.5", "224.0.0.1", "240.0.0.1",
    "[::]", "[::1]", "[fc00::1]", "[fe80::1]", "[ff02::1]",
    "[2001:db8::1]", "[::ffff:127.0.0.1]", "[::ffff:7f00:1]"
  ];
  for (const host of blocked) {
    const result = qr.analyzePayload("https://" + host + "/");
    assert.equal(result.verdict, "BLOCK", host + " should be blocked");
  }
  for (const host of ["8.8.8.8", "1.1.1.1", "172.15.0.1", "172.32.0.1", "100.63.255.255", "100.128.0.1", "198.20.0.1"]) {
    const result = qr.analyzePayload("https://" + host + "/");
    assert.notEqual(result.verdict, "BLOCK", host + " should not be classified as private");
  }
});

test("QR Shield blocks reserved non-public hostname suffixes", () => {
  for (const host of ["localhost", "printer.local", "metadata.google.internal", "example.test", "example.invalid", "example.onion", "example.arpa"]) {
    const result = qr.analyzePayload("https://" + host + "/");
    assert.equal(result.verdict, "BLOCK", host + " should be blocked");
  }
});

test("QR Shield detects nested private redirects and never echoes sensitive query or fragment values", () => {
  const redirect = qr.analyzePayload("https://example.com/go?next=https%3A%2F%2F127.0.0.1%2F");
  assert.equal(redirect.verdict, "HIGH_RISK");
  assert.ok(redirect.indicators.some(item => item.includes("local, private, or device-metadata")));
  const sensitive = qr.analyzePayload("https://example.com/callback?access_token=very-secret#session=another-secret");
  assert.equal(sensitive.sensitive, true);
  assert.doesNotMatch(JSON.stringify(sensitive), /very-secret|another-secret/);
  const encoded = qr.analyzePayload("https://example.com/go?next=https%253A%252F%252F192.168.1.1%252F");
  assert.equal(encoded.verdict, "HIGH_RISK");
  assert.ok(encoded.indicators.some(item => item.includes("local, private, or device-metadata")));
  const wifi = qr.analyzePayload("WIFI:T:WPA;S:TestNetwork;P:do-not-disclose-this;;");
  assert.equal(wifi.verdict, "SENSITIVE");
  assert.doesNotMatch(JSON.stringify(wifi), /TestNetwork|do-not-disclose-this/);
});

test("QR image decoder enforces type and byte limits and fails closed without BarcodeDetector",async()=>{
 assert.equal(image.validateQrImageFile({type:"image/png",size:1024}),null);
 assert.equal(image.validateQrImageFile({type:"image/svg+xml",size:1024}),"UNSUPPORTED_TYPE");
 assert.equal(image.validateQrImageFile({type:"image/png",size:10*1024*1024+1}),"INVALID_SIZE");
 const result=await image.decodeQrImageFile({type:"image/png",size:100},{});
 assert.equal(result.error,"UNSUPPORTED_BROWSER");
});
test("SafeLink and QR Shield normalize alternate numeric IPv4 and mapped IPv6 before private-host checks",()=>{
 const privateUrls=[
  "https://2130706433/",
  "https://0x7f000001/",
  "https://0177.0.0.1/",
  "https://127.1/",
  "https://[::ffff:7f00:1]/"
 ];
 for(const value of privateUrls){
  assert.throws(()=>analyzer.analyze(value),value+" must be rejected by SafeLink");
  assert.equal(qr.analyzePayload(value).verdict,"BLOCK",value+" must be blocked by QR Shield");
 }
});

test("QR image decoder closes an oversized decoded bitmap after rejecting its dimensions",async()=>{
 let closed=false;
 class BarcodeDetector { async detect(){return [];} }
 const result=await image.decodeQrImageFile({type:"image/png",size:1024},{
  BarcodeDetector,
  createImageBitmap:async()=>({width:10000,height:5000,close(){closed=true;}})
 });
 assert.equal(result.ok,false);
 assert.equal(result.error,"IMAGE_DIMENSIONS_TOO_LARGE");
 assert.equal(closed,true);
});

test("Android UI exposes separate SafeLink and QR Shield screens with bilingual labels",()=>{
 const html=fs.readFileSync(path.join(root,"index.html"),"utf8");
 for(const id of ["safelink","qr","safeLinkUrl","qrPayload","qrImage","safeLinkAnalyze","qrAnalyze","qrScanImage"])assert.match(html,new RegExp('id="'+id+'"'));
 assert.match(html,/data-ar="فحص QR محلي"/);assert.match(html,/data-ar="تحليل الرابط"/);
});

test("QR image decoder uses the bundled local jsQR fallback without BarcodeDetector",async()=>{
 let closed=false,called=false;
 const result=await image.decodeQrImageFile({type:"image/png",size:1024},{
  createImageBitmap:async()=>({width:2,height:2,close(){closed=true;}}),
  document:{createElement(name){assert.equal(name,"canvas");return {width:0,height:0,getContext(){return {drawImage(){},getImageData(){return {data:new Uint8ClampedArray(16)}}};}};}},
  jsQR(data,width,height,options){called=true;assert.equal(width,2);assert.equal(height,2);assert.equal(options.inversionAttempts,"attemptBoth");return {data:"https://example.com/shared"};}
 });
 assert.equal(result.ok,true);assert.deepEqual(result.payloads,["https://example.com/shared"]);
 assert.equal(called,true);assert.equal(closed,true);
});
test("QR image decoder returns unique bounded payloads and closes a successfully decoded bitmap", async () => {
  const first = "https://first.example/path";
  const payloads = [first, first, "x".repeat(image.MAX_PAYLOAD_LENGTH + 1)];
  for (let index = 0; index < 22; index++) payloads.push("https://qr-" + index + ".example/");
  let closed = false;
  let requestedFormats;
  class BarcodeDetector {
    constructor(options) { requestedFormats = options.formats; }
    async detect(bitmap) {
      assert.equal(bitmap.width, 320);
      assert.equal(bitmap.height, 240);
      return payloads.map(rawValue => ({ rawValue }));
    }
  }
  const result = await image.decodeQrImageFile({ type: "image/jpeg", size: 2048 }, {
    BarcodeDetector,
    createImageBitmap: async () => ({
      width: 320,
      height: 240,
      close() { closed = true; }
    })
  });
  assert.deepEqual(requestedFormats, ["qr_code"]);
  assert.equal(result.ok, true);
  assert.equal(result.payloads.length, image.MAX_CODES);
  assert.equal(result.payloads[0], first);
  assert.equal(new Set(result.payloads).size, result.payloads.length);
  assert.equal(result.oversizedCount, 1);
  assert.equal(result.skippedCount, 3);
  assert.equal(result.truncated, true);
  assert.equal(closed, true);
});

test("QR image decoder closes the bitmap when native QR detection throws", async () => {
  let closed = false;
  class BarcodeDetector {
    async detect() { throw new Error("simulated decoder failure"); }
  }
  const result = await image.decodeQrImageFile({ type: "image/webp", size: 512 }, {
    BarcodeDetector,
    createImageBitmap: async () => ({
      width: 64,
      height: 64,
      close() { closed = true; }
    })
  });
  assert.deepEqual(result, { ok: false, error: "DECODE_FAILED" });
  assert.equal(closed, true);
});

test("QR image UI discloses when image scan results are incomplete",()=>{
 const js=fs.readFileSync(path.join(root,"security-tools.js"),"utf8");
 assert.match(js,/Coverage note:/);
 assert.match(js,/oversizedCount/);
 assert.match(js,/skippedCount/);
 assert.match(js,/smaller sections/);
 assert.match(js,/if\(decoded\.oversizedCount\|\|decoded\.skippedCount\|\|decoded\.truncated\)/);
 assert.match(js,/qrResult\.appendChild\(note\)/);
});

test("Local SafeLink and QR warnings use a review state, not a confirmed-threat verdict",()=>{
 const html=fs.readFileSync(path.join(root,"index.html"),"utf8")+"\n"+fs.readFileSync(path.join(root,"app.js"),"utf8");
 const js=fs.readFileSync(path.join(root,"security-tools.js"),"utf8");
 assert.match(html,/\.risk-review\{border:1px solid/);
 assert.match(js,/Review indicators — not a confirmed threat/);
 assert.match(js,/Local QR indicators only; not a confirmed threat or antivirus verdict/);
 assert.match(html,/for\(const flag of urlFlags\)add/);
});

test("Settings gear provides a direct path to the detailed video report",()=>{
 const html=fs.readFileSync(path.join(root,"index.html"),"utf8");
 const app=fs.readFileSync(path.join(root,"app.js"),"utf8");
 const settingsStart=html.indexOf('id="settings"');
 const settingsEnd=html.indexOf("</section>",settingsStart);
 const settings=settingsStart>=0&&settingsEnd>=0?html.slice(settingsStart,settingsEnd):"";
 assert.match(settings,/id="openReportFromSettings"[^>]*data-go="report"/);
 assert.match(settings,/data-en="Open video report" data-ar="فتح تقرير الفيديو"/);
 assert.match(app,/function renderReport\(\)/);
 for(const field of ["YouTube publication date (not original creation date): ","Publishing channel / account (platform metadata): ","Original creator: ","Public official contact: ","Likes: ","Virus / malware scan: NOT PERFORMED","Hacker / channel-account compromise: NOT CHECKED","Video authenticity: NOT ESTABLISHED","AI-generated video / image: NOT ANALYZED","Composite images / visual manipulation: NOT ANALYZED","Fraud / impersonation / deception: NOT DETERMINED","False or fabricated event: NOT VERIFIED"])assert.ok(app.includes(field),field+" must appear in the report");
});
test("A global Report shortcut is available from every Android screen",()=>{
 const html=fs.readFileSync(path.join(root,"index.html"),"utf8");
 const app=fs.readFileSync(path.join(root,"app.js"),"utf8");
 const headerStart=html.indexOf("<header>");
 const headerEnd=html.indexOf("</header>",headerStart);
 const header=headerStart>=0&&headerEnd>=0?html.slice(headerStart,headerEnd+9):"";
 assert.ok(header.includes('data-go="report"'));
 assert.ok(header.includes('data-en="Report" data-ar="التقرير"'));
 assert.ok(html.includes('id="report"'));
 assert.ok(app.includes('document.querySelectorAll("[data-go]").forEach(b=>b.addEventListener("click",()=>go(b.dataset.go)))'));
});

test("QR Shield sends extracted web URLs through the local SafeLink analyzer without external reputation requests",()=>{
 const bridge=require("../www/qr-safelink-bridge.js");
 const microsoft=bridge.analyze("https://www.microsoft.com/",qr,analyzer);
 assert.equal(microsoft.qr.type,"WEB_URL");
 assert.equal(microsoft.extractedUrlDomain,"www.microsoft.com");
 assert.equal(microsoft.safeLink.verdict,"NO_OBVIOUS_FLAGS");
 assert.equal(microsoft.combinedVerdict,"NO_OBVIOUS_FLAGS");
 assert.deepEqual(microsoft.externalReputation,{status:"NOT_CONNECTED",performed:false,provider:null,message:"External reputation checking is not connected. No external reputation request was made."});
 const warning=bridge.analyze("https://microsoft.com/login",qr,analyzer);
 assert.ok(["REVIEW","CAUTION","HIGH_RISK","BLOCK"].includes(warning.combinedVerdict));
 assert.notEqual(warning.combinedVerdict,"NO_OBVIOUS_FLAGS");
 assert.ok(warning.safeLink.flags.length>0);
 const lookalike=bridge.analyze("https://micr0soft-login.com/verify",qr,analyzer);
 assert.equal(lookalike.combinedVerdict,"HIGH_RISK");
 assert.notEqual(lookalike.combinedVerdict,"NO_OBVIOUS_FLAGS");
 const privateDestination=bridge.analyze("http://127.0.0.1/",qr,analyzer);
 assert.equal(privateDestination.qr.verdict,"BLOCK");
 assert.equal(privateDestination.safeLink,null);
 assert.ok(privateDestination.safeLinkError);
 assert.equal(privateDestination.combinedVerdict,"BLOCK");
});
test("QR/SafeLink bridge never reports clear when local SafeLink analysis fails",()=>{
 const bridge=require("../www/qr-safelink-bridge.js");
 const longUrl="https://example.com/"+ "a".repeat(2050);
 const incomplete=bridge.analyze(longUrl,qr,analyzer);
 assert.equal(incomplete.qr.type,"WEB_URL");
 assert.equal(incomplete.safeLink,null);
 assert.match(incomplete.safeLinkError,/2048 characters/);
 assert.equal(incomplete.combinedVerdict,"REVIEW");
 assert.notEqual(incomplete.combinedVerdict,"NO_OBVIOUS_FLAGS");

 const strongQrWarning=bridge.analyze("https://user:pass@example.com/",qr,analyzer);
 assert.equal(strongQrWarning.qr.verdict,"HIGH_RISK");
 assert.equal(strongQrWarning.safeLink,null);
 assert.ok(strongQrWarning.safeLinkError);
 assert.equal(strongQrWarning.combinedVerdict,"HIGH_RISK");
});
test("SafeLink never returns a clear verdict when any local warning indicator exists",()=>{
 for(const url of ["https://example.com/login","https://example.com:8443/","https://bit.ly/short"]){
  const result=analyzer.analyze(url);
  assert.ok(result.flags.length>0,url+" must have a local indicator");
  assert.notEqual(result.verdict,"NO_OBVIOUS_FLAGS",url+" must not be classified as clear");
 }
});
test("QR/SafeLink bridge result is represented in the unified report and disconnected reputation stays explicit",()=>{
 const app=fs.readFileSync(path.join(root,"app.js"),"utf8");
 const js=fs.readFileSync(path.join(root,"security-tools.js"),"utf8");
 assert.match(js,/Combined QR\/SafeLink verdict:/);
 assert.match(js,/External reputation: NOT CONNECTED/);
 assert.match(app,/if\(reportData\.qr\)lines\.push\("","QR SHIELD"/);
 assert.match(app,/reportData\.qr/);
});
