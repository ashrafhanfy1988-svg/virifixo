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
 assert.doesNotMatch(js,/payload\.slice\(0,80\)/,"decoded QR payloads must not be previewed in UI");
 assert.match(js,/if\(result\.sensitive\) \$\("qrPayload"\)\.value="";/,"sensitive manually pasted QR data should be cleared after review");
 assert.doesNotMatch(js,/\$\("qrPayload"\)\.value=decoded\.payloads/,"image-decoded QR data should not be copied into a visible text field");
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
});


test("SafeLink redacts OAuth tokens in query strings and hash fragments",()=>{
 const cases=[
  "https://example.com/callback?access_token=query-secret&state=ok",
  "https://example.com/callback#access_token=fragment-secret&state=ok",
  "https://example.com/callback#id_token=jwt-secret",
  "https://example.com/callback#/finish?refresh_token=refresh-secret"
 ];
 for(const input of cases){
  const result=privacy.redactSensitiveUrl(input);
  assert.equal(result.ok,true);
  assert.equal(result.redacted,true);
  assert.doesNotMatch(result.url,/query-secret|fragment-secret|jwt-secret|refresh-secret/);
  assert.match(decodeURIComponent(result.url),/\[REDACTED\]/);
 }
});

test("SafeLink rejects embedded credentials and preserves non-sensitive URL data",()=>{
 const rejected=privacy.redactSensitiveUrl("https://user:password@example.com/path");
 assert.equal(rejected.ok,false);
 const clean=privacy.redactSensitiveUrl("https://example.com/path?campaign=spring#section");
 assert.equal(clean.ok,true);
 assert.equal(clean.redacted,false);
 assert.equal(clean.url,"https://example.com/path?campaign=spring#section");
});

test("QR Shield flags private hosts, brand look-alikes, redirect destinations and tokenized URLs",()=>{
 const privateHost=qr.analyzePayload("http://127.0.0.1/admin");
 assert.equal(privateHost.verdict,"BLOCK");
 const lookalike=qr.analyzePayload("https://paypa1.example/login");
 assert.equal(lookalike.verdict,"HIGH_RISK");
 const redirect=qr.analyzePayload("https://trusted.example/continue?next=https%3A%2F%2Fevil.example%2Flogin");
 assert.equal(redirect.verdict,"HIGH_RISK");
 assert.ok(redirect.indicators.some(item=>/redirect-style parameter/i.test(item)));
 const tokenized=qr.analyzePayload("https://example.com/callback#access_token=do-not-display");
 assert.equal(tokenized.sensitive,true);
 assert.ok(tokenized.indicators.some(item=>/access\/session token/i.test(item)));
 assert.doesNotMatch(JSON.stringify(tokenized),/do-not-display/);
});

test("QR Shield treats punycode and plain HTTP as caution indicators",()=>{
 const punycode=qr.analyzePayload("https://xn--pple-43d.example/");
 assert.equal(punycode.verdict,"CAUTION");
 assert.ok(punycode.indicators.some(item=>/punycode/i.test(item)));
 const insecure=qr.analyzePayload("http://example.com/");
 assert.equal(insecure.verdict,"CAUTION");
 assert.ok(insecure.indicators.some(item=>/unencrypted HTTP/i.test(item)));
});
