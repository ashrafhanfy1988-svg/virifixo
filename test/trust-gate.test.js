"use strict";
const test=require("node:test"),assert=require("node:assert/strict");
globalThis.VIRIFIXOSafeLink=require("../mobile/www/safelink.js");
const {reviewUrl,fingerprintFile}=require("../mobile/www/trust-gate.js");
test("pre-click wraps SafeLink signals and preserves unperformed checks",async()=>{
 const r=await reviewUrl("https://bit.ly/example");
 assert.equal(r.ok,true);assert.equal(r.kind,"pre_click");
 assert.equal(r.redirectStatus,"NOT_CHECKED");
 assert.equal(r.reputationStatus,"NOT_CONNECTED");
 assert.ok(r.checks.some(x=>x.name==="Malware scan"&&x.status==="not_performed"));
});
test("pre-click rejects unsupported schemes and does not open URLs",async()=>{
 const r=await reviewUrl("javascript:alert(1)");
 assert.equal(r.ok,false);
});
test("pre-upload fingerprints bytes locally and clearly disclaims malware scanning",async()=>{
 const bytes=new TextEncoder().encode("VIRIFIXO test fixture");
 const file={name:"sample.txt",size:bytes.length,type:"text/plain",arrayBuffer:async()=>bytes.buffer};
 const r=await fingerprintFile(file);
 assert.equal(r.ok,true);assert.match(r.sha256,/^[a-f0-9]{64}$/);
 assert.equal(r.verdict,"NOT_SECURITY_SCANNED");
 assert.ok(r.checks.some(x=>x.name==="Malware scan"&&x.status==="not_performed"));
 assert.match(r.message,/NOT been scanned/i);
});
test("pre-upload rechecks actual byte length after reading",async()=>{
 let read=false;
 const r=await fingerprintFile({name:"lying-size.bin",size:1,type:"application/octet-stream",arrayBuffer:async()=>{read=true;return new Uint8Array(100*1024*1024+1).buffer;}});
 assert.equal(read,true);
 assert.equal(r.ok,false);
 assert.match(r.error,/100 MB/);
});
test("pre-upload rejects oversized files before reading",async()=>{
 let read=false;
 const r=await fingerprintFile({name:"large.bin",size:100*1024*1024+1,type:"application/octet-stream",arrayBuffer:async()=>{read=true;return new ArrayBuffer(0)}});
 assert.equal(r.ok,false);assert.equal(read,false);
});
