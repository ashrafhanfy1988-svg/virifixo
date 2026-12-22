"use strict";
const {test}=require("node:test"),assert=require("node:assert/strict");
const {validate,decode}=require("../mobile/www/qr-image.js");
test("QR image input enforces supported types and size",()=>{
 assert.equal(validate({type:"image/jpeg",size:100}),null);
 assert.equal(validate({type:"image/gif",size:100}),"UNSUPPORTED_TYPE");
 assert.equal(validate({type:"image/png",size:0}),"INVALID_SIZE");
 assert.equal(validate({type:"image/png",size:10*1024*1024+1}),"INVALID_SIZE");
});
test("QR image decode refuses missing offline decoder",async()=>{
 const r=await decode({type:"image/png",size:20},{createImageBitmap(){},document:{createElement(){}}});
 assert.equal(r.ok,false);assert.equal(r.error,"DECODER_UNAVAILABLE");
});
test("QR image decode reads locally, bounds pixels, deduplicates and closes bitmap",async()=>{
 let closed=0,draw=0;
 const env={
  VIRIFIXOJsQR(){return [{data:"https://example.com"},{data:"https://example.com"},{data:"hello"}]},
  createImageBitmap:async()=>({width:100,height:80,close(){closed++}}),
  document:{createElement(){return {width:0,height:0,getContext(){return {drawImage(){draw++},getImageData(){return {data:new Uint8ClampedArray(100*80*4)}}}}}}}
 };
 const r=await decode({type:"image/png",size:500},env);
 assert.equal(r.ok,true);assert.deepEqual(r.payloads,["https://example.com","hello"]);
 assert.equal(closed,1);assert.equal(draw,1);
});
test("QR image decoder rejects excessive dimensions and still closes bitmap",async()=>{
 let closed=0;
 const env={VIRIFIXOJsQR(){},createImageBitmap:async()=>({width:100000,height:100000,close(){closed++}}),document:{createElement(){throw Error("must not allocate")}}};
 const r=await decode({type:"image/jpeg",size:100},env);
 assert.equal(r.error,"IMAGE_DIMENSIONS_TOO_LARGE");assert.equal(closed,1);
});
