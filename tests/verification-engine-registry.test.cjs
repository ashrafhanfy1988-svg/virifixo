"use strict";
const test=require("node:test");
const assert=require("node:assert/strict");
const registry=require("../public/verification-engine-registry.js");

test("missing inputs never become positive safety results",()=>{
 const r=registry.buildReport();
 for(const id of ["url_phishing","qr_payload"])assert.equal(r.checks.find(x=>x.id===id).status,"NOT_CHECKED");
 for(const id of ["ai_media_detection","malware_scan","c2pa_provenance"])assert.equal(r.checks.find(x=>x.id===id).status,"NOT_TESTED");
 assert.equal(r.recommendation,"CHECKS_INCOMPLETE");
});
test("ordinary HTTPS URL reports only no obvious URL-text flags",()=>{
 const c=registry.safeLink("https://example.com/news");
 assert.equal(c.status,"NO_OBVIOUS_FLAGS");
 assert.match(c.limitations.join(" "),/does not prove|do not prove|not prove/i);
 assert.equal(c.privacyMode,"local");
});
test("URL indicators require caution but do not claim confirmed malware",()=>{
 const c=registry.safeLink("http://bit.ly/login?next=https%3A%2F%2Fevil.example");
 assert.equal(c.status,"RISK_INDICATORS");
 assert.doesNotMatch(c.summary,/virus|malware detected|confirmed phishing/i);
});
test("private destinations are rejected without contacting them",()=>{
 const c=registry.safeLink("http://127.0.0.1/admin");
 assert.equal(c.status,"NOT_CHECKED");
});
test("QR token values are not exposed in report evidence",()=>{
 const c=registry.qrShield("https://paypa1.example.com/login?access_token=do-not-leak");
 assert.equal(c.status,"RISK_INDICATORS");
 assert.doesNotMatch(JSON.stringify(c),/do-not-leak/);
});
test("QR payload is analyzed as text and never auto-opened",()=>{
 const c=registry.qrShield("https://example.com/path");
 assert.equal(c.domain,"qr");
 assert.match(c.limitations.join(" "),/No DNS/);
});
test("report recommendation remains incomplete while critical engines are absent",()=>{
 const r=registry.buildReport({url:"https://example.com"});
 assert.equal(r.recommendation,"CHECKS_INCOMPLETE");
 assert.ok(r.checks.every(c=>c.checkedAt&&c.engineName&&c.status));
});
