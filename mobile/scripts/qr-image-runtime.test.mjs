"use strict";
import test from "node:test";
import assert from "node:assert/strict";
import image from "../www/qr-image.js";

function fakeEnvironment({ width=640, height=480, detected=[] }={}) {
  const calls={closed:0,detected:0};
  class BarcodeDetector {
    constructor(options){ assert.deepEqual(options,{formats:["qr_code"]}); }
    async detect(bitmap){ calls.detected++; assert.equal(bitmap.width,width); return detected; }
  }
  return {
    calls,
    env:{
      BarcodeDetector,
      async createImageBitmap(file){ assert.equal(file.type,"image/png"); return {width,height,close(){calls.closed++;}}; }
    }
  };
}
const png={type:"image/png",size:2048};

test("QR image decoder extracts unique payloads locally and releases bitmap",async()=>{
  const {env,calls}=fakeEnvironment({detected:[
    {rawValue:"https://example.com/a"},
    {rawValue:"https://example.com/a"},
    {rawValue:"WIFI:T:WPA;S:guest;;"},
    {rawValue:""}
  ]});
  const result=await image.decodeQrImageFile(png,env);
  assert.equal(result.ok,true);
  assert.deepEqual(result.payloads,["https://example.com/a","WIFI:T:WPA;S:guest;;"]);
  assert.equal(result.oversizedCount,0);
  assert.equal(calls.detected,1);
  assert.equal(calls.closed,1);
});

test("QR image decoder rejects excessive pixel dimensions and still closes bitmap",async()=>{
  const {env,calls}=fakeEnvironment({width:10000,height:5000});
  const result=await image.decodeQrImageFile(png,env);
  assert.deepEqual(result,{ok:false,error:"IMAGE_DIMENSIONS_TOO_LARGE"});
  assert.equal(calls.detected,0);
  assert.equal(calls.closed,1);
});

test("QR image decoder caps payload length and number of returned codes",async()=>{
  const detected=[
    {rawValue:"x".repeat(image.MAX_PAYLOAD_LENGTH+1)},
    ...Array.from({length:image.MAX_CODES+2},(_,i)=>({rawValue:"qr-payload-"+i}))
  ];
  const {env,calls}=fakeEnvironment({detected});
  const result=await image.decodeQrImageFile(png,env);
  assert.equal(result.ok,true);
  assert.equal(result.oversizedCount,1);
  assert.equal(result.payloads.length,image.MAX_CODES);
  assert.equal(result.skippedCount,2);
  assert.equal(result.truncated,true);
  assert.equal(calls.closed,1);
});

test("QR image decoder fails closed when bitmap decoding throws",async()=>{
  const env={BarcodeDetector:class{async detect(){return[];}},async createImageBitmap(){throw new Error("decode failed");}};
  const result=await image.decodeQrImageFile(png,env);
  assert.deepEqual(result,{ok:false,error:"DECODE_FAILED"});
});


test("QR image decoder rejects unsupported MIME types and oversized files before bitmap allocation",async()=>{
  let allocations=0;
  const env={BarcodeDetector:class{},async createImageBitmap(){allocations++;return {width:1,height:1,close(){}};}};
  assert.deepEqual(await image.decodeQrImageFile({type:"image/gif",size:100},env),{ok:false,error:"UNSUPPORTED_TYPE"});
  assert.deepEqual(await image.decodeQrImageFile({type:"image/png",size:image.MAX_IMAGE_BYTES+1},env),{ok:false,error:"INVALID_SIZE"});
  assert.equal(allocations,0);
});

test("QR image decoder fails closed when BarcodeDetector is unavailable",async()=>{
  const result=await image.decodeQrImageFile(png,{createImageBitmap:async()=>({width:1,height:1,close(){}})});
  assert.deepEqual(result,{ok:false,error:"UNSUPPORTED_BROWSER"});
});

test("QR image decoder releases bitmap when QR detection throws",async()=>{
  let closed=0;
  const env={
    BarcodeDetector:class{async detect(){throw new Error("detector failure");}},
    async createImageBitmap(){return {width:320,height:240,close(){closed++;}};}
  };
  const result=await image.decodeQrImageFile(png,env);
  assert.deepEqual(result,{ok:false,error:"DECODE_FAILED"});
  assert.equal(closed,1);
});
