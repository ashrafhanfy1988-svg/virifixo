"use strict";
const test=require("node:test"),assert=require("node:assert/strict");
globalThis.VIRIFIXOSafeLink=require("../mobile/www/safelink.js");
const {reviewUrl,fingerprintFile,inspectFileSignature}=require("../mobile/www/trust-gate.js");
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
 const r=await fingerprintFile({name:"lying-size.bin",size:1,type:"application/octet-stream",arrayBuffer:async()=>{read=true;return{byteLength:100*1024*1024+1};}});
 assert.equal(read,true);
 assert.equal(r.ok,false);
 assert.match(r.error,/100 MB/);
});
test("pre-upload rejects oversized files before reading",async()=>{
 let read=false;
 const r=await fingerprintFile({name:"large.bin",size:100*1024*1024+1,type:"application/octet-stream",arrayBuffer:async()=>{read=true;return new ArrayBuffer(0)}});
 assert.equal(r.ok,false);assert.equal(read,false);
});

test("file signature recognizes a PNG header",async()=>{
 const bytes=Uint8Array.from([137,80,78,71,13,10,26,10]);
 const file={name:"image.png",size:bytes.length,type:"image/png",slice:(a,b)=>({arrayBuffer:async()=>bytes.slice(a,b).buffer}),arrayBuffer:async()=>bytes.buffer};
 const r=await inspectFileSignature(file);
 assert.equal(r.detectedType,"png");assert.equal(r.status,"recognized");assert.equal(r.mismatch,false);
});
test("file signature flags a misleading extension and MIME type",async()=>{
 const bytes=Uint8Array.from([137,80,78,71,13,10,26,10]);
 const file={name:"photo.jpg",size:bytes.length,type:"image/jpeg",slice:(a,b)=>({arrayBuffer:async()=>bytes.slice(a,b).buffer}),arrayBuffer:async()=>bytes.buffer};
 const r=await inspectFileSignature(file);
 assert.equal(r.detectedType,"png");assert.equal(r.status,"mismatch");assert.equal(r.mismatch,true);
});
test("unrecognized file signatures remain inconclusive, not clean",async()=>{
 const bytes=Uint8Array.from([1,2,3,4,5,6]);
 const file={name:"unknown.bin",size:bytes.length,type:"application/octet-stream",slice:(a,b)=>({arrayBuffer:async()=>bytes.slice(a,b).buffer}),arrayBuffer:async()=>bytes.buffer};
 const r=await inspectFileSignature(file);
 assert.equal(r.detectedType,"unknown");assert.equal(r.status,"unrecognized");assert.equal(r.mismatch,false);
});

test("EBML container signature does not mislabel Matroska as WebM",async()=>{
 const bytes=Uint8Array.from([0x1a,0x45,0xdf,0xa3,0x93,0x42,0x82,0x88]);
 const file={name:"clip.mkv",size:bytes.length,type:"video/x-matroska",slice:(a,b)=>({arrayBuffer:async()=>bytes.slice(a,b).buffer}),arrayBuffer:async()=>bytes.buffer};
 const r=await inspectFileSignature(file);
 assert.equal(r.detectedType,"ebml");assert.equal(r.status,"recognized");assert.equal(r.mismatch,false);
});
test("ISO BMFF HEIF and AVIF brands are distinguished from MP4",async()=>{
 const make=(brand,name,type)=>{const bytes=new TextEncoder().encode("0000ftyp"+brand);return{name,size:bytes.length,type,slice:(a,b)=>({arrayBuffer:async()=>bytes.slice(a,b).buffer}),arrayBuffer:async()=>bytes.buffer};};
 assert.equal((await inspectFileSignature(make("heic","image.heic","image/heic"))).detectedType,"heif");
 assert.equal((await inspectFileSignature(make("avif","image.avif","image/avif"))).detectedType,"avif");
});
