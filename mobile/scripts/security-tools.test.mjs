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
 assert.equal(analyzer.isPrivateHost("172.16.0.1"),true);
 assert.equal(analyzer.isPrivateHost("172.32.0.1"),false);
 assert.equal(analyzer.isPrivateHost("169.254.169.254"),true);
 assert.equal(analyzer.isPrivateHost("::1"),true);
 assert.equal(analyzer.isPrivateHost("fc00::1"),true);
 assert.equal(analyzer.isPrivateHost("::ffff:127.0.0.1"),true);
});
test("SafeLink returns limited indicators for risky-looking URL text without contacting the destination",()=>{
 const result=analyzer.analyze("http://paypa1.example/login");
 assert.equal(result.ok,true);assert.equal(result.verdict,"REVIEW");
 assert.ok(result.flags.some(flag=>flag.code==="HTTP_NOT_ENCRYPTED"));
 assert.ok(result.flags.some(flag=>flag.code==="SENSITIVE_LANGUAGE"));
 assert.equal(result.hostname,"paypa1.example");
 assert.ok(result.limitations.some(item=>item.includes("not sent")));
 const redirect=analyzer.analyze("https://example.com/go?next=https%3A%2F%2Fother.example%2Flogin");
 assert.ok(redirect.flags.some(flag=>flag.code==="EXTERNAL_REDIRECT_PARAMETER"));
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
 const result=qr.analyzePayload("https://paypa1.example/login");
 assert.equal(result.verdict,"HIGH_RISK");
 const js=fs.readFileSync(path.join(root,"security-tools.js"),"utf8");
 assert.doesNotMatch(js,/window\.open|location\.href|window\.location|XMLHttpRequest|sendBeacon|WebSocket|fetch\(/);
});
test("QR image decoder enforces type and byte limits and fails closed without BarcodeDetector",async()=>{
 assert.equal(image.validateQrImageFile({type:"image/png",size:1024}),null);
 assert.equal(image.validateQrImageFile({type:"image/svg+xml",size:1024}),"UNSUPPORTED_TYPE");
 assert.equal(image.validateQrImageFile({type:"image/png",size:10*1024*1024+1}),"INVALID_SIZE");
 const result=await image.decodeQrImageFile({type:"image/png",size:100},{});
 assert.equal(result.error,"UNSUPPORTED_BROWSER");
});
test("Android UI exposes separate SafeLink and QR Shield screens with bilingual labels",()=>{
 const html=fs.readFileSync(path.join(root,"index.html"),"utf8");
 for(const id of ["safelink","qr","safeLinkUrl","qrPayload","qrImage","safeLinkAnalyze","qrAnalyze","qrScanImage"])assert.match(html,new RegExp('id="'+id+'"'));
 assert.match(html,/data-ar="فحص QR محلي"/);assert.match(html,/data-ar="تحليل الرابط"/);
});
