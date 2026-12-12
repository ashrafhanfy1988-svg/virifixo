"use strict";
const {test}=require("node:test");
const assert=require("node:assert/strict");
const {
  MAX_IMAGE_BYTES, MAX_CODES, validateQrImageFile, decodeQrImageFile
}=require("../public/qr-image.js");

test("QR image helper accepts only supported non-empty image types within 10 MB",()=>{
  assert.equal(validateQrImageFile({type:"image/jpeg",size:1024}),null);
  assert.equal(validateQrImageFile({type:"image/png",size:MAX_IMAGE_BYTES}),null);
  assert.equal(validateQrImageFile({type:"image/svg+xml",size:100}),"UNSUPPORTED_TYPE");
  assert.equal(validateQrImageFile({type:"image/gif",size:100}),"UNSUPPORTED_TYPE");
  assert.equal(validateQrImageFile({type:"image/jpeg",size:0}),"INVALID_SIZE");
  assert.equal(validateQrImageFile({type:"image/jpeg",size:MAX_IMAGE_BYTES+1}),"INVALID_SIZE");
});

test("QR image decoding deduplicates payloads, caps results and closes the bitmap",async()=>{
  let closed=false;
  const values=[
    {rawValue:"https://example.org/a"},
    {rawValue:"https://example.org/a"},
    {rawValue:"x".repeat(4097)},
    ...Array.from({length:25},(_,i)=>({rawValue:"payload-"+i}))
  ];
  class FakeDetector { async detect(bitmap){ assert.equal(bitmap.marker,"local-bitmap"); return values; } }
  const env={
    BarcodeDetector:FakeDetector,
    async createImageBitmap(file){ assert.equal(file.name,"qr.png"); return {marker:"local-bitmap",width:100,height:100,close(){closed=true;}}; }
  };
  const result=await decodeQrImageFile({name:"qr.png",type:"image/png",size:500},env);
  assert.equal(result.ok,true);
  assert.equal(result.payloads[0],"https://example.org/a");
  assert.equal(result.payloads.length,MAX_CODES);
  assert.equal(result.oversizedCount,1);
  assert.equal(result.truncated,true);
  assert.equal(closed,true);
});

test("QR image decoder fails closed when browser APIs are unavailable",async()=>{
  const result=await decodeQrImageFile({type:"image/png",size:100},{});
  assert.deepEqual(result,{ok:false,error:"UNSUPPORTED_BROWSER"});
});

test("QR image decoder closes its bitmap when native detection fails",async()=>{
  let closed=false;
  class BrokenDetector { async detect(){ throw new Error("decode failed"); } }
  const env={
    BarcodeDetector:BrokenDetector,
    async createImageBitmap(){return {width:100,height:100,close(){closed=true;}};}
  };
  const result=await decodeQrImageFile({type:"image/jpeg",size:100},env);
  assert.deepEqual(result,{ok:false,error:"DECODE_FAILED"});
  assert.equal(closed,true);
});

test("QR image decoder never returns over-limit payloads",async()=>{
  class FakeDetector { async detect(){return [{rawValue:"z".repeat(4097)}];} }
  const env={BarcodeDetector:FakeDetector,async createImageBitmap(){return {width:100,height:100,close(){}};}};
  const result=await decodeQrImageFile({type:"image/webp",size:100},env);
  assert.equal(result.ok,true);
  assert.deepEqual(result.payloads,[]);
  assert.equal(result.oversizedCount,1);
});


test("QR image decoder rejects excessive pixel dimensions before barcode detection and closes bitmap",async()=>{
 let detected=false, closed=false;
 class FakeDetector { async detect(){detected=true;return [];} }
 const env={
  BarcodeDetector:FakeDetector,
  async createImageBitmap(){return {width:10000,height:5000,close(){closed=true;}};}
 };
 const result=await decodeQrImageFile({type:"image/png",size:100},env);
 assert.deepEqual(result,{ok:false,error:"IMAGE_DIMENSIONS_TOO_LARGE"});
 assert.equal(detected,false);
 assert.equal(closed,true);
});
