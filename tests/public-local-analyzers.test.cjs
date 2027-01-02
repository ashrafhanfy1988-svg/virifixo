const test=require("node:test");
const assert=require("node:assert/strict");
const safe=require("../public/safelink-analyzer.js");
const qr=require("../public/qr-shield.js");

test("SafeLink flags credential-style URLs without claiming reputation verification",()=>{
 const result=safe.analyze("https://example.com/login/verify");
 assert.equal(result.ok,true);
 assert.equal(result.verdict,"REVIEW");
 assert.ok(result.flags.some(flag=>flag.code==="SENSITIVE_LANGUAGE"));
 assert.ok(result.limitations.some(item=>item.includes("No DNS, reputation, malware")));
});

test("SafeLink rejects private destinations and embedded credentials",()=>{
 assert.throws(()=>safe.analyze("http://127.0.0.1/admin"),/Local, private/);
 assert.throws(()=>safe.analyze("https://user:pass@example.com"),/embedded credentials/);
});

test("SafeLink recognizes nested external redirects without following them",()=>{
 const result=safe.analyze("https://example.com/?next=https%3A%2F%2Foutside.example%2Flogin");
 assert.ok(result.flags.some(flag=>flag.code==="EXTERNAL_REDIRECT_PARAMETER"));
 assert.ok(result.limitations.some(item=>item.includes("Redirects were not followed")));
});

test("QR Shield never reproduces Wi-Fi password in result indicators",()=>{
 const result=qr.analyzePayload("WIFI:T:WPA;S:Guest;P:SecretPass123;;");
 assert.equal(result.type,"WIFI_CONFIGURATION");
 assert.equal(result.sensitive,true);
 assert.ok(result.indicators.some(item=>item.includes("password")));
 assert.ok(!JSON.stringify(result).includes("SecretPass123"));
});

test("QR Shield flags a look-alike web destination for review",()=>{
 const result=qr.analyzePayload("https://paypa1.example/login");
 assert.equal(result.type,"WEB_URL");
 assert.ok(["HIGH_RISK","CAUTION"].includes(result.verdict));
 assert.ok(result.indicators.length>0);
});

test("QR Shield does not treat an ordinary HTTPS URL as proven safe",()=>{
 const result=qr.analyzePayload("https://example.com/");
 assert.equal(result.type,"WEB_URL");
 assert.equal(result.verdict,"REVIEW");
 assert.ok(result.indicators.some(item=>item.includes("reputation")));
});
