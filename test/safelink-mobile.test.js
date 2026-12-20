"use strict";
const test=require("node:test"), assert=require("node:assert/strict");
const {analyzeUrl}=require("../mobile/www/safelink.js");
test("rejects malformed and non-web URLs",()=>{
 assert.equal(analyzeUrl("").ok,false); assert.equal(analyzeUrl("not a url").ok,false);
 assert.equal(analyzeUrl("javascript:alert(1)").ok,false);
});
test("blocks local and private destinations",()=>{
 for(const u of ["http://localhost/","http://127.0.0.1/","http://10.0.0.1/","http://192.168.1.2/","http://169.254.1.1/","http://[::1]/"])
  assert.equal(analyzeUrl(u).blocked,true,u);
});
test("flags HTTP, shorteners, punycode and suspicious brand-like host labels",()=>{
 assert.ok(analyzeUrl("http://example.com").flags.some(x=>x.code==="HTTP_NOT_ENCRYPTED"));
 assert.ok(analyzeUrl("https://bit.ly/x").flags.some(x=>x.code==="SHORTENED_URL"));
 assert.ok(analyzeUrl("https://xn--pple-43d.com").flags.some(x=>x.code==="PUNYCODE_HOST"));
 assert.ok(analyzeUrl("https://paypal-login.attacker.example").flags.some(x=>x.code==="POSSIBLE_BRAND_IMPERSONATION"));
});
test("redacts sensitive query values",()=>{
 const r=analyzeUrl("https://example.com/?access_token=secret-value&campaign=spring");
 assert.ok(r.flags.some(x=>x.code==="SENSITIVE_PARAMETER"));
 assert.equal(r.normalizedUrl.includes("secret-value"),false);
 assert.ok(r.normalizedUrl.includes("campaign=spring"));
});
test("does not claim a clean URL is safe or contact the destination",()=>{
 const r=analyzeUrl("https://example.org/");
 assert.equal(r.verdict,"NO_KNOWN_INDICATORS");
 assert.match(r.message,/does not prove/i);
 assert.equal(r.redirectStatus,"NOT_CHECKED");
 assert.equal(r.reputationStatus,"NOT_CONNECTED");
});

test("blocks documentation, benchmarking and multicast address ranges",()=> {
 for(const u of [
  "http://198.51.100.7/","http://203.0.113.9/","http://198.18.0.1/",
  "http://198.19.255.254/","http://192.88.99.1/","http://[ff02::1]/"
 ]) assert.equal(analyzeUrl(u).blocked,true,u);
});
test("blocks IPv4-mapped IPv6 private and loopback destinations",()=>{
 for(const u of ["http://[::ffff:127.0.0.1]/","http://[::ffff:7f00:1]/","http://[::ffff:0a00:1]/","http://[::ffff:192.168.1.2]/"])
  assert.equal(analyzeUrl(u).blocked,true,u);
});
