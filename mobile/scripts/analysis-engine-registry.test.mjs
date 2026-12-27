import test from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
const require=createRequire(import.meta.url);
const registry=require("../www/analysis-engine-registry.js");

test("unified registry exposes unconnected high-risk engines as NOT_TESTED",()=>{
 const report=registry.buildReport();
 for(const id of ["ai_media_detection","malware_scan","c2pa_provenance"]){
  const check=report.checks.find(item=>item.id===id);
  assert.equal(check.status,"NOT_TESTED",id);
 }
 assert.equal(report.outcome,"PARTIAL_REVIEW");
});

test("SafeLink is run locally and its limited no-flags result is not called safe",()=>{
 const report=registry.buildReport({url:"https://example.com/article"});
 const check=report.checks.find(item=>item.id==="safe_link");
 assert.equal(check.status,"NO_OBVIOUS_FLAGS");
 assert.match(check.summary,/No obvious indicators/);
 assert.doesNotMatch(check.summary,/safe|secure|clean/i);
 assert.ok(check.limitations.some(item=>/does not prove/i.test(item)));
});

test("SafeLink warnings are promoted to review statuses without asserting malware",()=>{
 const report=registry.buildReport({url:"http://bit.ly/login?next=https%3A%2F%2Fevil.example"});
 const check=report.checks.find(item=>item.id==="safe_link");
 assert.equal(check.status,"HIGH_RISK_INDICATORS");
 assert.equal(report.outcome,"REVIEW_REQUIRED");
 assert.doesNotMatch(check.summary,/malware detected|virus detected/i);
});

test("QR Shield output is included without opening or transmitting its payload",()=>{
 const payload="https://paypa1.example.com/login?token=secret-value";
 const report=registry.buildReport({qrPayload:payload});
 const check=report.checks.find(item=>item.id==="qr_shield");
 assert.equal(check.status,"HIGH_RISK_INDICATORS");
 assert.doesNotMatch(JSON.stringify(check),/secret-value/);
 assert.ok(check.limitations.some(item=>/No DNS/i.test(item)));
});

test("Document Verification preserves measured-only and not-verified evidence states",()=>{
 const bytes=new TextEncoder().encode("image-placeholder");
 const file={type:"image/jpeg",size:bytes.length,arrayBuffer:async()=>bytes.buffer};
 const report=registry.buildReport({document:{
  file,dimensions:{width:640,height:480},metadata:{Model:"Example"},
  selection:{country:"SA",authority:"unknown",documentType:"passport"}
 }});
 const check=report.checks.find(item=>item.id==="document_verification");
 assert.equal(check.status,"PARTIAL_REVIEW");
 const checks=check.evidence.checks;
 assert.ok(checks.some(item=>item.status==="MEASURED_ONLY"));
 assert.ok(checks.some(item=>item.status==="NOT_VERIFIED"));
});

test("missing inputs remain NOT_TESTED and are not silently promoted",()=>{
 const report=registry.buildReport({url:"",qrPayload:"",document:null});
 for(const id of ["safe_link","qr_shield","document_verification"]) {
  assert.equal(report.checks.find(item=>item.id===id).status,"NOT_TESTED");
 }
});

test("invalid SafeLink input returns ERROR rather than a clean result",()=>{
 const report=registry.buildReport({url:"javascript:alert(1)"});
 assert.equal(report.checks.find(item=>item.id==="safe_link").status,"ERROR");
 assert.equal(report.outcome,"INCOMPLETE");
});
