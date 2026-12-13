"use strict";
const {test}=require("node:test");
const assert=require("node:assert/strict");
const {analyzePayload}=require("../public/qr-shield.js");
const {analyzeUrl}=require("../lib/safelink.js");
const {redactSensitiveUrl}=require("../public/safelink-privacy.js");

test("QR Shield and SafeLink preserve sensitivity warnings without exposing shared secret values",()=>{
 const raw="https://example.org/callback?sessionid=private-session#/complete?access_token=private-route-token&state=keep";
 const qr=analyzePayload(raw);
 assert.equal(qr.sensitive,true);
 assert.ok(qr.indicators.some(x=>x.includes("access/session token")));
 for(const secret of ["private-session","private-route-token"]) {
  assert.equal(JSON.stringify(qr).includes(secret),false);
 }

 const prepared=redactSensitiveUrl(raw);
 assert.equal(prepared.ok,true);
 assert.equal(prepared.redacted,true);
 for(const secret of ["private-session","private-route-token"]) {
  assert.equal(prepared.url.includes(secret),false);
 }
 assert.ok(prepared.url.includes("REDACTED"));

 const safeLink=analyzeUrl(prepared.url);
 assert.equal(safeLink.ok,true);
 assert.ok(safeLink.flags.some(flag=>flag.code==="SENSITIVE_URL_PARAMETER"));
 for(const secret of ["private-session","private-route-token"]) {
  assert.equal(JSON.stringify(safeLink).includes(secret),false);
 }
});

test("SafeLink privacy helper redacts encoded parameter names and multiple fragment formats",()=>{
 const inputs=[
  "https://example.org/?%61ccess_token=encoded-access",
  "https://example.org/#refresh_token=plain-fragment",
  "https://example.org/#/oauth/callback?sessionid=route-session",
  "https://example.org/#state=ok&client_secret=fragment-client-secret"
 ];
 const secrets=["encoded-access","plain-fragment","route-session","fragment-client-secret"];
 for(const input of inputs) {
  const result=redactSensitiveUrl(input);
  assert.equal(result.ok,true,input);
  assert.equal(result.redacted,true,input);
  for(const secret of secrets) assert.equal(result.url.includes(secret),false,input);
 }
});

test("SafeLink API request construction uses the sanitized URL and fails closed without the privacy helper",()=>{
 const app=require("node:fs").readFileSync(require("node:path").join(__dirname,"../public/app.js"),"utf8");
 assert.match(app,/window\.VIRIFIXOSafeLinkPrivacy/);
 assert.match(app,/privacy\.redactSensitiveUrl\(input\)/);
 assert.match(app,/JSON\.stringify\(\{url: sanitizedInput\.url\}\)/);
 assert.doesNotMatch(app,/JSON\.stringify\(\{url: input\}\)/);
 assert.match(app,/Privacy protection is unavailable\. No request was sent/);
});


test("SafeLink privacy helper is loaded before the application can send analysis requests",()=>{
 const html=require("node:fs").readFileSync(require("node:path").join(__dirname,"../public/index.html"),"utf8");
 const helper=html.indexOf('<script defer src="safelink-privacy.js"></script>');
 const app=html.indexOf('<script defer src="app.js"></script>');
 assert.ok(helper>=0 && app>helper);
});
