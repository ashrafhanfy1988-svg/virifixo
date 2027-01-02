import test from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
const require=createRequire(import.meta.url);
const registry=require("../www/verification-engine-registry.js");

test("missing inputs and unavailable detectors stay explicitly untested",()=>{
 const r=registry.buildReport();
 for(const id of ["url_phishing","qr_payload"])assert.equal(r.checks.find(x=>x.id===id).status,"NOT_CHECKED");
 for(const id of ["ai_media_detection","malware_scan","c2pa_provenance"])assert.equal(r.checks.find(x=>x.id===id).status,"NOT_TESTED");
 assert.equal(r.recommendation,"CHECKS_INCOMPLETE");
});
test("ordinary HTTPS URL only reports absence of obvious local text indicators",()=>{
 const c=registry.safeLink("https://example.com/news");
 assert.equal(c.status,"NO_OBVIOUS_FLAGS");
 assert.equal(c.privacyMode,"local");
 assert.match(c.limitations.join(" "),/does not prove|do not prove|not prove/i);
});
test("suspicious URL text produces indicators, not a confirmed malware claim",()=>{
 const c=registry.safeLink("http://bit.ly/login?next=https%3A%2F%2Fevil.example");
 assert.equal(c.status,"RISK_INDICATORS");
 assert.doesNotMatch(c.summary,/virus|malware detected|confirmed phishing/i);
});
test("private destinations are rejected by the local analyzer",()=>{
 const c=registry.safeLink("http://127.0.0.1/admin");
 assert.equal(c.status,"NOT_CHECKED");
});
test("QR token values do not leak into report evidence",()=>{
 const c=registry.qrShield("https://paypa1.example.com/login?access_token=do-not-leak");
 assert.equal(c.status,"RISK_INDICATORS");
 assert.doesNotMatch(JSON.stringify(c),/do-not-leak/);
});
test("QR review remains local and does not contact or open the destination",()=>{
 const c=registry.qrShield("https://example.com/path");
 assert.equal(c.domain,"qr");
 assert.match(c.limitations.join(" "),/No DNS/);
 assert.equal(c.privacyMode,"local");
});
test("all checks carry evidence contract metadata and missing critical engines prevent a clean recommendation",()=>{
 const r=registry.buildReport({url:"https://example.com"});
 assert.equal(r.recommendation,"CHECKS_INCOMPLETE");
 assert.ok(r.checks.every(c=>c.checkedAt&&c.engineName&&c.status&&c.inputScope&&c.coverage));
});

test("URL query secrets are never copied into local report evidence",()=>{
 const c=registry.safeLink("https://example.com/login?access_token=do-not-leak");
 assert.equal(c.privacyMode,"local");
 assert.doesNotMatch(JSON.stringify(c),/do-not-leak/);
});


test("generic QR web REVIEW remains inconclusive without reputation checks",()=>{
 const c=registry.qrShield("https://example.com/");
 assert.equal(c.status,"INCONCLUSIVE");
 assert.match(c.limitations.join(" "),/No DNS/);
});
test("unsupported QR content needing review is not reported as no obvious flags",()=>{
 const c=registry.qrShield("opaque text payload");
 assert.equal(c.status,"INCONCLUSIVE");
});
test("rejected private URL input remains not checked with an explicit reason",()=>{
 const c=registry.safeLink("http://127.0.0.1/admin");
 assert.equal(c.status,"NOT_CHECKED");
 assert.equal(c.failureReason,"URL_INPUT_REJECTED");
});
test("unconnected engines carry an explicit machine-readable failure reason",()=>{
 const c=registry.buildReport().checks.find(x=>x.id==="malware_scan");
 assert.equal(c.status,"NOT_TESTED");
 assert.equal(c.failureReason,"ENGINE_NOT_CONNECTED");
});


test("unexpected SafeLink engine exceptions are errors rather than silently untested inputs",()=>{
 const analyzer=require("../www/safelink-analyzer.js");
 const original=analyzer.analyze;
 analyzer.analyze=()=>{throw new Error("simulated engine defect");};
 try{
  const c=registry.safeLink("https://example.com/");
  assert.equal(c.status,"ERROR");
  assert.equal(c.failureReason,"LOCAL_URL_ANALYZER_ERROR");
 }finally{analyzer.analyze=original;}
});


test("unknown SafeLink analyzer verdicts remain inconclusive instead of clean",()=>{
 const analyzer=require("../www/safelink-analyzer.js");
 const original=analyzer.analyze;
 analyzer.analyze=()=>({verdict:"UNRECOGNIZED",message:"unknown",flags:[],limitations:[]});
 try{
  const result=registry.safeLink("https://example.com/");
  assert.equal(result.status,"INCONCLUSIVE");
 }finally{analyzer.analyze=original;}
});
test("SafeLink only reports no obvious flags for an explicit clean local verdict",()=>{
 const analyzer=require("../www/safelink-analyzer.js");
 const original=analyzer.analyze;
 analyzer.analyze=()=>({verdict:"NO_OBVIOUS_FLAGS",message:"No obvious local text flags.",flags:[],limitations:["Text-only"]});
 try{
  assert.equal(registry.safeLink("https://example.com/").status,"NO_OBVIOUS_FLAGS");
 }finally{analyzer.analyze=original;}
});
