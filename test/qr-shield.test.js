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

test("QR Shield warns about credential-bearing and token-bearing URLs without echoing secrets",()=>{
 const credentials=analyzePayload("https://user:pass@example.com/");
 assert.equal(credentials.verdict,"HIGH_RISK");
 assert.equal(JSON.stringify(credentials).includes("user"),false);
 assert.equal(JSON.stringify(credentials).includes("pass"),false);
 const token=analyzePayload("https://example.com/?access_token=secret-token-value");
 assert.equal(token.verdict,"SENSITIVE");
 assert.equal(JSON.stringify(token).includes("secret-token-value"),false);
});

test("QR Shield preserves high-risk verdicts when a spoofed domain also carries a secret",()=>{
 const result=analyzePayload("https://paypa1.example/login?access_token=private-value");
 assert.equal(result.verdict,"HIGH_RISK");
 assert.equal(result.sensitive,true);
 assert.equal(JSON.stringify(result).includes("private-value"),false);
 assert.ok(result.indicators.some(x=>x.includes("access/session token or secret")));
});

test("QR Shield detects common API and refresh-token query parameter names",()=>{
 for(const key of ["api_key","apikey","refresh_token","id_token","client_secret","jwt","password"]) {
  const result=analyzePayload("https://example.org/?"+key+"=hidden-value");
  assert.equal(result.verdict,"SENSITIVE",key);
  assert.equal(result.sensitive,true,key);
  assert.equal(JSON.stringify(result).includes("hidden-value"),false,key);
 }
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

test("QR Shield warns about redirect parameters without contacting the destination",()=>{
 const result=analyzePayload("https://example.org/continue?next=https%3A%2F%2Fattacker.example%2Flogin");
 assert.equal(result.verdict,"HIGH_RISK");
 assert.ok(result.indicators.some(x=>x.includes("redirect-style parameter")));
 assert.equal(result.host,"example.org");
});

test("QR Shield detects phishing-style sign-in and payment lures as warnings, not proof",()=>{
 const result=analyzePayload("https://example.org/secure/account/verify-payment");
 assert.equal(result.verdict,"CAUTION");
 assert.ok(result.indicators.some(x=>x.includes("not proof of fraud")));
});

test("QR Shield flags direct IP destinations",()=>{
 const result=analyzePayload("https://203.0.113.10/login");
 assert.equal(result.verdict,"CAUTION");
 assert.ok(result.indicators.some(x=>x.includes("IP address")));
});

test("QR Shield detects external redirect destinations without following them",()=>{
 const result=analyzePayload("https://example.org/?redirect=https%3A%2F%2Foutside.example%2F");
 assert.equal(result.host,"example.org");
 assert.ok(result.indicators.some(x=>x.includes("different website")));
});

test("QR Shield detects nested and double-encoded external redirect destinations without following them",()=>{
 const nested=analyzePayload("https://portal.example.org/?next="+encodeURIComponent("https://relay.example.net/?url="+encodeURIComponent("https://attacker.example/login")));
 assert.equal(nested.verdict,"HIGH_RISK");
 assert.ok(nested.indicators.some(x=>x.includes("nested or encoded destinations")));
 const doubleEncoded=analyzePayload("https://portal.example.org/?redirect="+encodeURIComponent(encodeURIComponent("https://attacker.example/verify")));
 assert.equal(doubleEncoded.verdict,"HIGH_RISK");
 assert.ok(doubleEncoded.indicators.some(x=>x.includes("different website")));
 assert.equal(nested.host,"portal.example.org");
});

test("QR Shield flags bank and financial-service impersonation wording as caution, not proof",()=>{
 for(const url of [
  "https://alrajhi-secure.example/login",
  "https://snb-verification.example/",
  "https://riyadbank-account.example/"
 ]) {
  const result=analyzePayload(url);
  assert.equal(result.verdict,"CAUTION",url);
  assert.ok(result.indicators.some(x=>x.includes("bank or financial-service name")),url);
 }
});

test("QR Shield flags government-claim wording on non-government domains",()=>{
 for(const url of [
  "https://absher-login.example/",
  "https://ministry-services.example/",
  "https://gov-sa-portal.example/"
 ]) {
  const result=analyzePayload(url);
  assert.equal(result.verdict,"CAUTION",url);
  assert.ok(result.indicators.some(x=>x.includes("government-related wording")),url);
 }
 const governmentDomain=analyzePayload("https://portal.gov.sa/");
 assert.equal(governmentDomain.verdict,"REVIEW");
 assert.equal(governmentDomain.indicators.some(x=>x.includes("government-related wording")),false);
});

test("QR Shield flags mixed-script Unicode look-alike hosts after URL punycode normalization",()=>{
 const result=analyzePayload("https://раypal.example/");
 assert.equal(result.verdict,"CAUTION");
 assert.ok(result.indicators.some(x=>x.includes("punycode")));
});

test("QR Shield does not treat generic .com domains containing gov as official government domains",()=>{
 const spoofed=analyzePayload("https://portal.gov.com/");
 assert.equal(spoofed.verdict,"CAUTION");
 assert.ok(spoofed.indicators.some(x=>x.includes("government-related wording")));
 for(const url of ["https://portal.gov.sa/","https://service.gov.uk/","https://agency.gov/"]) {
  const official=analyzePayload(url);
  assert.equal(official.verdict,"REVIEW",url);
  assert.equal(official.indicators.some(x=>x.includes("government-related wording")),false,url);
 }
});


test("QR Shield detects encoded and fragment-based secrets without exposing values",()=>{
 for(const url of [
  "https://example.org/?%61ccess_token=encoded-secret",
  "https://example.org/callback#access_token=fragment-secret",
  "https://example.org/callback#state=ok&refresh_token=fragment-refresh-secret",
  "https://example.org/?SESSIONID=session-secret"
 ]) {
  const result=analyzePayload(url);
  assert.equal(result.sensitive,true,url);
  assert.equal(result.verdict,"SENSITIVE",url);
  const serialized=JSON.stringify(result);
  for(const secret of ["encoded-secret","fragment-secret","fragment-refresh-secret","session-secret"]) {
   assert.equal(serialized.includes(secret),false,url);
  }
 }
});

test("QR Shield preserves a stronger phishing verdict when a fragment contains a secret",()=>{
 const result=analyzePayload("https://paypa1.example/callback#access_token=fragment-private");
 assert.equal(result.verdict,"HIGH_RISK");
 assert.equal(result.sensitive,true);
 assert.equal(JSON.stringify(result).includes("fragment-private"),false);
});


test("QR Shield catches bank-name look-alikes and concatenated Saudi bank labels",()=>{
 for(const url of [
  "https://alrajh1.example/login",
  "https://bankalbilad.example/",
  "https://secure.riyadbnk.example/"
 ]) {
  const result=analyzePayload(url);
  assert.equal(result.verdict,"CAUTION",url);
  assert.ok(result.indicators.some(x=>x.includes("bank or financial-service name")),url);
 }
});

test("QR Shield does not flag bank names appearing only in URL paths or query values",()=>{
 for(const url of [
  "https://example.org/alrajhi/about",
  "https://example.org/?next=albilad"
 ]) {
  const result=analyzePayload(url);
  assert.equal(result.verdict,"REVIEW",url);
  assert.equal(result.indicators.some(x=>x.includes("bank or financial-service name")),false,url);
 }
});


test("QR Shield keeps transport and redirect risk verdicts when URL also contains secrets",()=>{
 const insecure=analyzePayload("http://example.org/?access_token=private-http-token");
 assert.equal(insecure.verdict,"CAUTION");
 assert.equal(insecure.sensitive,true);
 assert.ok(insecure.indicators.some(x=>x.includes("unencrypted HTTP")));
 assert.equal(JSON.stringify(insecure).includes("private-http-token"),false);

 const shortened=analyzePayload("https://bit.ly/example?session=private-session");
 assert.equal(shortened.verdict,"CAUTION");
 assert.equal(shortened.sensitive,true);
 assert.ok(shortened.indicators.some(x=>x.includes("shortening service")));
 assert.equal(JSON.stringify(shortened).includes("private-session"),false);
});


test("QR Shield avoids substring-only brand alerts while retaining deceptive brand labels",()=>{
 for(const url of [
  "https://notpaypal.example/",
  "https://myamazon-tools.example/",
  "https://googleusercontent.example/"
 ]) {
  const result=analyzePayload(url);
  assert.notEqual(result.verdict,"HIGH_RISK",url);
  assert.equal(result.indicators.some(x=>x.includes("brand name") || x.includes("اسماً تجارياً")),false,url);
 }
 for(const url of [
  "https://paypal-login.attacker.example/",
  "https://secure-paypal.attacker.example/",
  "https://google-login-check.example/",
  "https://youtube.com.attacker.example/"
 ]) {
  const result=analyzePayload(url);
  assert.equal(result.verdict,"HIGH_RISK",url);
  assert.ok(result.indicators.some(x=>x.includes("brand name") || x.includes("اسماً تجارياً")),url);
 }
});


test("QR Shield identifies private and device-metadata hosts inside redirect destinations without contacting them",()=>{
 for(const target of [
  "http://127.0.0.1/admin",
  "http://192.168.1.1/",
  "http://metadata.google.internal/latest/meta-data/"
 ]) {
  const url="https://portal.example/continue?next="+encodeURIComponent(target);
  const result=analyzePayload(url);
  assert.equal(result.verdict,"HIGH_RISK",target);
  assert.ok(result.indicators.some(x=>x.includes("local, private, or device-metadata host")),target);
  assert.equal(result.host,"portal.example");
 }
 const direct=analyzePayload("https://metadata.google.internal/latest/meta-data/");
 assert.equal(direct.verdict,"BLOCK");
});
