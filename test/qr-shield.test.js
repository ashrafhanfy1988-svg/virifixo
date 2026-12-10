"use strict";
const {test}=require("node:test");
const assert=require("node:assert/strict");
const {analyzePayload}=require("../public/qr-shield.js");

test("QR Shield flags Wi-Fi payloads without exposing embedded passwords",()=>{
 const result=analyzePayload("WIFI:T:WPA;S:Office;P:SuperSecret123;;");
 assert.equal(result.verdict,"SENSITIVE");
 assert.equal(result.type,"WIFI_CONFIGURATION");
 assert.equal(JSON.stringify(result).includes("SuperSecret123"),false);
});

test("QR Shield identifies private/local destinations",()=>{
 for(const url of ["http://127.0.0.1/admin","http://192.168.1.1/","http://localhost/","http://10.0.0.8/"]){
  assert.equal(analyzePayload(url).verdict,"BLOCK",url);
 }
});

test("QR Shield blocks IPv4-mapped IPv6 private and loopback targets",()=>{
 for(const url of ["http://[::ffff:127.0.0.1]/","http://[::ffff:7f00:1]/","http://[::ffff:192.168.1.2]/"]){
  assert.equal(analyzePayload(url).verdict,"BLOCK",url);
 }
});

test("QR Shield does not misclassify look-alike hostnames as known shorteners",()=>{
 const result=analyzePayload("https://evilbit.ly/path");
 assert.equal(result.verdict,"REVIEW");
 assert.equal(result.indicators.some(x=>x.includes("shortening service")),false);
});

test("QR Shield warns about shortened URLs and non-HTTPS links",()=>{
 const shortened=analyzePayload("https://bit.ly/example");
 assert.equal(shortened.verdict,"CAUTION");
 assert.ok(shortened.indicators.some(x=>x.includes("shortening service")));
 const http=analyzePayload("http://example.com/path");
 assert.equal(http.verdict,"CAUTION");
});

test("QR Shield warns about credential-bearing and token-bearing URLs",()=>{
 assert.equal(analyzePayload("https://user:pass@example.com/").verdict,"HIGH_RISK");
 assert.equal(analyzePayload("https://example.com/?access_token=secret").verdict,"SENSITIVE");
});

test("QR Shield blocks non-web executable schemes and flags messaging actions",()=>{
 assert.equal(analyzePayload("javascript:alert(1)").verdict,"BLOCK");
 assert.equal(analyzePayload("sms:+15551234567?body=hello").verdict,"CAUTION");
});

test("QR Shield handles contact cards, unknown text and oversized payloads",()=>{
 assert.equal(analyzePayload("BEGIN:VCARD\nFN:Example\nEND:VCARD").verdict,"REVIEW");
 assert.equal(analyzePayload("arbitrary QR text").verdict,"REVIEW");
 assert.equal(analyzePayload("x".repeat(4097)).verdict,"REJECTED");
});

test("QR Shield flags deceptive brand labels and brand-like domains",()=>{
 for(const url of [
  "https://google.login-check.example/",
  "https://youtube.com.attacker.example/",
  "https://paypa1.example/",
  "https://g00gle.example/"
 ]) {
  const result=analyzePayload(url);
  assert.equal(result.verdict,"HIGH_RISK",url);
  assert.ok(result.indicators.some(x=>x.includes("brand name") || x.includes("اسماً تجارياً")),url);
 }
});

test("QR Shield accepts known official brand domains and their subdomains",()=>{
 for(const url of [
  "https://www.google.com/",
  "https://accounts.youtube.com/",
  "https://www.paypal.com/",
  "https://github.com/"
 ]) {
  const result=analyzePayload(url);
  assert.notEqual(result.verdict,"HIGH_RISK",url);
 }
});

test("QR Shield detects IDN/punycode and normalizes Unicode dot separators",()=>{
 const idn=analyzePayload("https://xn--pple-43d.com/");
 assert.equal(idn.verdict,"CAUTION");
 assert.ok(idn.indicators.some(x=>x.includes("punycode")));
 const unicodeDot=analyzePayload("https://example.com\u3002/");
 assert.equal(unicodeDot.host,"example.com");
});

test("QR Shield recognizes trailing-dot official domains without false brand alerts",()=>{
 const result=analyzePayload("https://youtube.com./watch");
 assert.notEqual(result.verdict,"HIGH_RISK");
});
