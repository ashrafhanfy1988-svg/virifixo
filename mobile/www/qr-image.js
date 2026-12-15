"use strict";
(function attachQrImage(root,factory){
 const api=factory();
 if(typeof module==="object"&&module.exports)module.exports=api;
 if(root){if(!root.VIRIFIXOJsQR&&root.jsQR)root.VIRIFIXOJsQR=root.jsQR;root.VIRIFIXOQrImage=api;}
})(typeof globalThis!=="undefined"?globalThis:this,function(){
 const MAX_IMAGE_BYTES=10*1024*1024,MAX_PIXELS=40000000,MAX_PAYLOAD=4096,MAX_CODES=20;
 const TYPES=new Set(["image/jpeg","image/png","image/webp"]);
 function validate(file){
  if(!file||!TYPES.has(file.type))return "UNSUPPORTED_TYPE";
  if(!Number.isFinite(file.size)||file.size<=0||file.size>MAX_IMAGE_BYTES)return "INVALID_SIZE";
  return null;
 }
 async function decode(file,env){
  env=env||globalThis;
  const error=validate(file);if(error)return {ok:false,error};
  if(typeof env.createImageBitmap!=="function"||typeof env.document?.createElement!=="function"||typeof env.VIRIFIXOJsQR!=="function")
   return {ok:false,error:"DECODER_UNAVAILABLE"};
  let bitmap;
  try{
   bitmap=await env.createImageBitmap(file);
   const w=Number(bitmap.width),h=Number(bitmap.height);
   if(!Number.isSafeInteger(w)||!Number.isSafeInteger(h)||w<1||h<1||w*h>MAX_PIXELS)return {ok:false,error:"IMAGE_DIMENSIONS_TOO_LARGE"};
   const canvas=env.document.createElement("canvas");canvas.width=w;canvas.height=h;
   const ctx=canvas.getContext("2d",{willReadFrequently:true});if(!ctx)return {ok:false,error:"CANVAS_UNAVAILABLE"};
   ctx.drawImage(bitmap,0,0,w,h);
   const pixels=ctx.getImageData(0,0,w,h);
   const decoded=env.VIRIFIXOJsQR(pixels.data,w,h,{inversionAttempts:"attemptBoth"});
   const raw=Array.isArray(decoded)?decoded:[decoded].filter(Boolean);
   const unique=[...new Set(raw.map(x=>x&&x.data).filter(x=>typeof x==="string"&&x.length>0))];
   const oversized=unique.filter(x=>x.length>MAX_PAYLOAD).length;
   const payloads=unique.filter(x=>x.length<=MAX_PAYLOAD).slice(0,MAX_CODES);
   return {ok:true,payloads,oversizedCount:oversized,skippedCount:Math.max(0,unique.length-payloads.length-oversized),truncated:unique.length>MAX_CODES+oversized};
  }catch(e){return {ok:false,error:e&&e.name==="SecurityError"?"IMAGE_READ_BLOCKED":"DECODE_FAILED"};}
  finally{if(bitmap&&typeof bitmap.close==="function")bitmap.close();}
 }
 return {MAX_IMAGE_BYTES,MAX_PIXELS,MAX_PAYLOAD,MAX_CODES,validate,decode};
});
