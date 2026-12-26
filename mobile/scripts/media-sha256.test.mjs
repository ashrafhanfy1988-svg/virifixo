import test from "node:test";
import assert from "node:assert/strict";
import { webcrypto } from "node:crypto";
import fs from "node:fs";

const html=fs.readFileSync("mobile/www/app.js","utf8");
const start=html.indexOf("async function sha256File(file)");
const end=html.indexOf("\n}",start+20)+2;
assert.ok(start>=0&&end>start,"SHA-256 helper must exist");
const source=html.slice(start,end);
const makeHasher=new Function("window","MAX_SHA256_BYTES",source+"; return sha256File;");
const sha256File=makeHasher({crypto:webcrypto},64*1024*1024);

test("SHA-256 matches the standard digest for the exact bytes abc",async()=>{
 const bytes=new TextEncoder().encode("abc");
 const result=await sha256File({size:bytes.length,arrayBuffer:async()=>bytes.buffer});
 assert.equal(result.ok,true);
 assert.equal(result.hash,"ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad");
});

test("large media skips hashing before allocating the file buffer",async()=>{
 let called=false;
 const result=await sha256File({size:64*1024*1024+1,arrayBuffer:async()=>{called=true;throw new Error("must not allocate");}});
 assert.equal(result.ok,false);
 assert.match(result.reason,/64 MB/);
 assert.equal(called,false);
});

test("missing Web Crypto is disclosed rather than treated as a successful hash",async()=>{
 const noCrypto=makeHasher({},64*1024*1024);
 const result=await noCrypto({size:3,arrayBuffer:async()=>new Uint8Array([1,2,3]).buffer});
 assert.equal(result.ok,false);
 assert.match(result.reason,/unavailable/i);
});
