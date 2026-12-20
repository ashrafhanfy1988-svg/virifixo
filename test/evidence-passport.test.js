"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const { webcrypto } = require("node:crypto");
const { createPassport, verifyPassport } = require("../mobile/www/evidence-passport.js");

function file(name, bytes, type="image/jpeg") {
  const data = Uint8Array.from(bytes);
  return { name, type, size:data.byteLength, arrayBuffer:async()=>data.buffer };
}

test("creates a versioned passport with SHA-256 and a linked event chain", async () => {
  const media=file("sample.jpg",[1,2,3,4]);
  const passport=await createPassport({file:media,report:{media:{lines:["Local EXIF read"]}},sourceContext:{platform:"Facebook"}},webcrypto,new Date("2026-12-20T07:00:00.000Z"));
  assert.equal(passport.schema,"org.virifixo.evidence-passport");
  assert.equal(passport.schemaVersion,"1.0");
  assert.match(passport.evidence.sha256,/^[a-f0-9]{64}$/);
  assert.equal(passport.eventLog.length,3);
  assert.equal(passport.eventLog[1].previousHash,passport.eventLog[0].hash);
  assert.equal(passport.eventChainHead,passport.eventLog[2].hash);
  assert.equal(passport.evidence.originalMediaEmbedded,false);
  const checked=await verifyPassport(passport,media,webcrypto);
  assert.deepEqual(checked,{ok:true,eventsValid:true,originalFileMatch:true,error:null});
});

test("detects a modified event and a broken event-chain link", async () => {
  const passport=await createPassport({file:file("a.png",[9,8,7]),report:{}},webcrypto);
  const altered=structuredClone(passport);
  altered.eventLog[1].details.sha256="0".repeat(64);
  assert.equal((await verifyPassport(altered,null,webcrypto)).ok,false);
  const broken=structuredClone(passport);
  broken.eventLog[2].previousHash="f".repeat(64);
  assert.equal((await verifyPassport(broken,null,webcrypto)).ok,false);
});

test("detects when a supplied original file does not match the fingerprint", async () => {
  const passport=await createPassport({file:file("original.png",[1,2,3]),report:{}},webcrypto);
  const checked=await verifyPassport(passport,file("changed.png",[1,2,4]),webcrypto);
  assert.equal(checked.eventsValid,true);
  assert.equal(checked.originalFileMatch,false);
});

test("rejects oversized evidence before reading file bytes", async () => {
  let read=false;
  const oversized={name:"large.bin",type:"application/octet-stream",size:100*1024*1024+1,arrayBuffer:async()=>{read=true;return new ArrayBuffer(0)}};
  await assert.rejects(()=>createPassport({file:oversized,report:{}},webcrypto),/100 MB/);
  assert.equal(read,false);
});

test("rejects an oversized actual media buffer even when declared size is small", async () => {
  const oversized={name:"lying-size.bin",type:"application/octet-stream",size:1,arrayBuffer:async()=>({byteLength:100*1024*1024+1})};
  await assert.rejects(()=>createPassport({file:oversized,report:{}},webcrypto),/100 MB/);
});

test("rejects oversized original media before reading it during verification", async () => {
  const passport=await createPassport({file:file("small.jpg",[1,2,3]),report:{}},webcrypto);
  let read=false;
  const oversized={name:"large-original.bin",type:"application/octet-stream",size:100*1024*1024+1,arrayBuffer:async()=>{read=true;return new ArrayBuffer(0)}};
  const checked=await verifyPassport(passport,oversized,webcrypto);
  assert.equal(checked.ok,false);
  assert.match(checked.error,/100 MB/);
  assert.equal(read,false);
});

test("requires a media file and secure cryptography", async () => {
  await assert.rejects(()=>createPassport({report:{}},webcrypto),/Choose a media file/);
  await assert.rejects(()=>createPassport({file:file("a",[1])},{ }),/Secure local cryptography/);
});

test("keeps account context and findings in the exported manifest", async () => {
  const context={platform:"WhatsApp",collectionMethod:"PROVIDED_BY_USER"};
  const report={safeLink:{lines:["No indicators"]}};
  const passport=await createPassport({file:file("clip.mp4",[5,6], "video/mp4"),report,sourceContext:context},webcrypto);
  assert.deepEqual(passport.accountSourceContext,context);
  assert.deepEqual(passport.findingsSnapshot,report);
  assert.match(passport.limitations.join(" "),/not independently trusted/);
});

test("rejects manifest tampering even when the event hashes are unchanged", async () => {
  const passport=await createPassport({file:file("proof.jpg",[1,3,5]),report:{media:{ok:true}}},webcrypto);
  const alteredEvidence=structuredClone(passport);
  alteredEvidence.evidence.sha256="0".repeat(64);
  assert.equal((await verifyPassport(alteredEvidence,null,webcrypto)).ok,false);
  const alteredFindings=structuredClone(passport);
  alteredFindings.findingsSnapshot={media:{ok:false}};
  assert.equal((await verifyPassport(alteredFindings,null,webcrypto)).ok,false);
  const alteredSource=structuredClone(passport);
  alteredSource.accountSourceContext={platform:"Facebook",identityStatus:"VERIFIED"};
  assert.equal((await verifyPassport(alteredSource,null,webcrypto)).ok,false);
  const alteredCase=structuredClone(passport);
  alteredCase.caseId="VF-TAMPERED";
  assert.equal((await verifyPassport(alteredCase,null,webcrypto)).ok,false);
});

test("rejects unsupported event-log lengths before processing events", async () => {
  const passport=await createPassport({file:file("proof.jpg",[3,5,7]),report:{}},webcrypto);
  passport.eventLog.push(null);
  const checked=await verifyPassport(passport,null,webcrypto);
  assert.equal(checked.ok,false);
  assert.match(checked.error,/length/i);
});

test("returns a validation failure instead of throwing on malformed event entries", async () => {
  const passport=await createPassport({file:file("proof.jpg",[2,4,6]),report:{}},webcrypto);
  const malformed=structuredClone(passport);
  malformed.eventLog[1]=null;
  const checked=await verifyPassport(malformed,null,webcrypto);
  assert.equal(checked.ok,false);
  assert.match(checked.error,/malformed/i);
});
