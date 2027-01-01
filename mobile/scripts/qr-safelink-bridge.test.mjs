"use strict";
import { createRequire } from "node:module";
const require=createRequire(import.meta.url);
const test=require("node:test");
const assert=require("node:assert/strict");
const {analyze}=require("../www/qr-safelink-bridge.js");
const qrShield=require("../www/qr-shield.js");
const safeLinkAnalyzer=require("../www/safelink-analyzer.js");
const webQr=(overrides={})=>({
 ok:true,type:"WEB_URL",verdict:"REVIEW",host:"example.com",
 indicators:["A web URL was identified. Its reputation and destination content have not been checked."],
 ...overrides
});
const safe=(overrides={})=>({
 ok:true,verdict:"NO_OBVIOUS_FLAGS",score:0,hostname:"example.com",
 flags:[],limitations:["Local text-only check."],...overrides
});
const qrAnalyzer=(result)=>({analyzePayload:()=>result});
const safeAnalyzer=(result)=>({analyze:()=>result});

test("fails closed when SafeLink analyzer is unavailable",()=>{
 const result=analyze("https://example.com",qrAnalyzer(webQr()),null);
 assert.equal(result.combinedVerdict,"REVIEW");
 assert.equal(result.safeLink,null);
 assert.match(result.safeLinkError,/unavailable/i);
});

test("fails closed when SafeLink throws",()=>{
 const result=analyze("https://example.com",qrAnalyzer(webQr()),{analyze(){throw new Error("test failure");}});
 assert.equal(result.combinedVerdict,"REVIEW");
 assert.equal(result.safeLink,null);
 assert.equal(result.safeLinkError,"test failure");
});

test("fails closed when SafeLink returns malformed or unknown verdict data",()=>{
 const result=analyze("https://example.com",qrAnalyzer(webQr()),safeAnalyzer({verdict:"UNKNOWN",flags:[],limitations:[]}));
 assert.equal(result.combinedVerdict,"REVIEW");
 assert.equal(result.safeLink,null);
 assert.match(result.safeLinkError,/invalid result/i);
});

test("uses SafeLink verdict for a clean generic QR web URL",()=>{
 const result=analyze("https://example.com",qrAnalyzer(webQr()),safeAnalyzer(safe()));
 assert.equal(result.combinedVerdict,"NO_OBVIOUS_FLAGS");
 assert.equal(result.safeLink.hostname,"example.com");
});

test("a SafeLink warning cannot be hidden by a generic QR result",()=>{
 const result=analyze("https://example.com",qrAnalyzer(webQr()),safeAnalyzer(safe({
  verdict:"NO_OBVIOUS_FLAGS",flags:[{code:"HTTP_NOT_ENCRYPTED"}]
 })));
 assert.equal(result.combinedVerdict,"REVIEW");
});

test("retains the more severe QR verdict",()=>{
 const result=analyze("https://example.com",qrAnalyzer(webQr({verdict:"HIGH_RISK",indicators:["Brand impersonation"]})),safeAnalyzer(safe()));
 assert.equal(result.combinedVerdict,"HIGH_RISK");
});

test("does not invoke SafeLink for non-web QR payloads",()=>{
 let called=false;
 const result=analyze("WIFI:...",qrAnalyzer({ok:true,type:"WIFI_CONFIGURATION",verdict:"SENSITIVE"}),{
  analyze(){called=true;return safe();}
 });
 assert.equal(called,false);
 assert.equal(result.combinedVerdict,"SENSITIVE");
 assert.equal(result.safeLink,null);
});

test("unknown QR verdicts are normalized to REVIEW",()=>{
 const result=analyze("opaque",qrAnalyzer({ok:true,type:"UNKNOWN_TEXT",verdict:"SOMETHING_NEW"}),null);
 assert.equal(result.combinedVerdict,"REVIEW");
});

test("external reputation remains explicitly disconnected",()=>{
 const result=analyze("https://example.com",qrAnalyzer(webQr()),safeAnalyzer(safe()));
 assert.deepEqual(result.externalReputation,{status:"NOT_CONNECTED",performed:false,provider:null,
  message:"External reputation checking is not connected. No external reputation request was made."});
});

test("preserves a QR BLOCK verdict when SafeLink rejects the same private destination",()=>{
 const result=analyze("http://127.0.0.1",qrAnalyzer({
  ok:true,type:"WEB_URL",verdict:"BLOCK",host:"127.0.0.1",indicators:["Private destination"]
 }),{analyze(){throw new Error("Private destinations are rejected.");}});
 assert.equal(result.combinedVerdict,"BLOCK");
 assert.match(result.safeLinkError,/private.*destinations/i);
});

test("real analyzers agree on a recognized public HTTPS domain",()=>{
 const result=analyze("https://www.microsoft.com/",qrShield,safeLinkAnalyzer);
 assert.equal(result.qr.type,"HTTPS_URL");
 assert.equal(result.safeLink.verdict,"NO_OBVIOUS_FLAGS");
 assert.equal(result.combinedVerdict,"NO_OBVIOUS_FLAGS");
});

test("real analyzers retain HTTP and phishing-language warnings",()=>{
 const http=analyze("http://example.com/",qrShield,safeLinkAnalyzer);
 const phishing=analyze("https://example.com/login",qrShield,safeLinkAnalyzer);
 assert.equal(http.combinedVerdict,"CAUTION");
 assert.ok(http.safeLink.flags.some(flag=>flag.code==="HTTP_NOT_ENCRYPTED"));
 assert.equal(phishing.combinedVerdict,"CAUTION");
 assert.ok(phishing.safeLink.flags.some(flag=>flag.code==="SENSITIVE_LANGUAGE"));
});

test("real analyzers identify shortened URLs without expanding or contacting them",()=>{
 const result=analyze("https://bit.ly/example",qrShield,safeLinkAnalyzer);
 assert.equal(result.combinedVerdict,"CAUTION");
 assert.ok(result.safeLink.flags.some(flag=>flag.code==="URL_SHORTENER"));
 assert.match(result.safeLink.limitations.join(" "),/not expanded/i);
});

test("preserves a QR BLOCK verdict when SafeLink is unavailable",()=>{
 const result=analyze("http://127.0.0.1",qrAnalyzer(webQr({verdict:"BLOCK"})),null);
 assert.equal(result.combinedVerdict,"BLOCK");
 assert.match(result.safeLinkError,/unavailable/i);
});

test("plain text QR payload is explicitly classified and does not invoke SafeLink",()=>{
 const result=analyze("Meeting at 10:00",qrShield,safeLinkAnalyzer);
 assert.equal(result.qr.type,"PLAIN_TEXT");
 assert.equal(result.combinedVerdict,"REVIEW");
 assert.equal(result.safeLink,null);
});
test("explicit HTTPS QR payload uses HTTPS_URL and is reviewed by SafeLink",()=>{
 const result=analyze("https://example.com/",qrShield,safeLinkAnalyzer);
 assert.equal(result.qr.type,"HTTPS_URL");
 assert.equal(result.safeLink.hostname,"example.com");
 assert.equal(result.combinedVerdict,"NO_OBVIOUS_FLAGS");
});
test("explicit HTTP QR payload is classified separately from HTTPS",()=>{
 const result=analyze("http://example.com/",qrShield,safeLinkAnalyzer);
 assert.equal(result.qr.type,"HTTP_URL");
 assert.equal(result.combinedVerdict,"CAUTION");
});
