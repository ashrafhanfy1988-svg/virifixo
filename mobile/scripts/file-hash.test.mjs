import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import {createHash,webcrypto} from "node:crypto";

const appPath=path.join(import.meta.dirname,"../www/app.js");
const source=fs.readFileSync(appPath,"utf8");
const match=source.match(/async function sha256File\(file\)\s*\{[\s\S]*?\n\}/);
assert.ok(match,"sha256File implementation must remain available in app.js");
const MAX=64*1024*1024;
function loadHashFunction(cryptoValue){
 return vm.runInNewContext("("+match[0]+")",{window:{crypto:cryptoValue},MAX_SHA256_BYTES:MAX});
}

test("Android local SHA-256 matches a known byte fixture",async()=>{
 const hash=loadHashFunction(webcrypto);
 const file=new Blob([Buffer.from("VIRIFIXO")],{type:"application/octet-stream"});
 const result=await hash(file);
 const expected=createHash("sha256").update("VIRIFIXO").digest("hex");
 assert.equal(result.ok,true);
 assert.equal(result.hash,expected);
 assert.equal(expected,"cef2e3f2c9c7c61ac877bc002d0820904198c7d9245fb7af855dd6ae80083833");
});

test("Android local SHA-256 rejects files above 64 MiB before reading bytes",async()=>{
 const hash=loadHashFunction(webcrypto);
 let read=false;
 const file={size:MAX+1,arrayBuffer:async()=>{read=true;throw new Error("must not read");}};
 const result=await hash(file);
 assert.equal(result.ok,false);
 assert.match(result.reason,/64 MB/);
 assert.equal(read,false);
});

test("Android local SHA-256 fails closed when Web Crypto is unavailable",async()=>{
 const hash=loadHashFunction({});
 const file=new Blob(["VIRIFIXO"]);
 const result=await hash(file);
 assert.equal(result.ok,false);
 assert.match(result.reason,/Web Crypto is unavailable/);
});
