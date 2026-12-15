import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
const require=createRequire(import.meta.url);
const __dirname=path.dirname(fileURLToPath(import.meta.url));
const root=path.join(__dirname,"../www");
const privacy=require("../www/safelink-privacy.js");
const qr=require("../www/qr-shield.js");
const image=require("../www/qr-image.js");
test("SafeLink requires caller consent before API request and redacts URL secrets",()=>{
 const safe=privacy.redactSensitiveUrl("https://example.com/path?access_token=private123");
 assert.equal(safe.ok,true);assert.equal(safe.redacted,true);assert.equal(safe.url.includes("private123"),false);
 const signed=privacy.redactSensitiveUrl("https://example.com/file?X-Amz-Signature=aws-secret&code_verifier=oauth-secret&state=csrf-secret");
 assert.equal(signed.ok,true);assert.equal(signed.redacted,true);
 for(const secret of ["aws-secret","oauth-secret","csrf-secret"])assert.equal(signed.url.includes(secret),false);
 const html=fs.readFileSync(path.join(root,"index.html"),"utf8");
 const js=fs.readFileSync(path.join(root,"security-tools.js"),"utf8");
 assert.match(html,/id="safeLinkConsent"/);assert.match(js,/if\(!\$\("safeLinkConsent"\)\.checked\)/);
 assert.ok(js.indexOf('if(!$("safeLinkConsent").checked)')<js.indexOf('fetch(API_BASE+"/api/safelink/analyze"'));
});
test("QR Shield analyzes text locally without opening links or network APIs",()=>{
 const result=qr.analyzePayload("https://paypa1.example/login");
 assert.equal(result.verdict,"HIGH_RISK");
 const js=fs.readFileSync(path.join(root,"security-tools.js"),"utf8");
 assert.doesNotMatch(js,/window\.open|location\.href|window\.location|XMLHttpRequest|sendBeacon|WebSocket/);
});
test("QR image decoder enforces type and byte limits and fails closed without BarcodeDetector",async()=>{
 assert.equal(image.validateQrImageFile({type:"image/png",size:1024}),null);
 assert.equal(image.validateQrImageFile({type:"image/svg+xml",size:1024}),"UNSUPPORTED_TYPE");
 assert.equal(image.validateQrImageFile({type:"image/png",size:10*1024*1024+1}),"INVALID_SIZE");
 const result=await image.decodeQrImageFile({type:"image/png",size:100},{});assert.equal(result.error,"UNSUPPORTED_BROWSER");
});
test("Android UI exposes separate SafeLink and QR Shield screens with bilingual labels",()=>{
 const html=fs.readFileSync(path.join(root,"index.html"),"utf8");
 for(const id of ["safelink","qr","safeLinkConsent","qrPayload","qrImage","safeLinkAnalyze","qrAnalyze","qrScanImage"])assert.match(html,new RegExp('id="'+id+'"'));
 assert.match(html,/data-ar="فحص QR محلي"/);assert.match(html,/data-ar="تحليل الرابط"/);
 const tools=fs.readFileSync(path.join(root,"security-tools.js"),"utf8");
 assert.match(tools,/payload hidden for privacy/);
 assert.doesNotMatch(tools,/payload\.slice\(0,80\)/);
});
