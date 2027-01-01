"use strict";
(function attachQrImage(root,factory){
 const api=factory();
 if(typeof module==="object"&&module.exports)module.exports=api;
 if(root)root.VIRIFIXOQrImage=api;
})(typeof globalThis!=="undefined"?globalThis:this,function(){
 const MAX_IMAGE_BYTES=10*1024*1024,MAX_PAYLOAD_LENGTH=4096,MAX_CODES=20,MAX_IMAGE_PIXELS=40000000;
 const SUPPORTED_TYPES=new Set(["image/jpeg","image/png","image/webp"]);
 function validateQrImageFile(file){
  if(!file||!SUPPORTED_TYPES.has(file.type))return "UNSUPPORTED_TYPE";
  if(!Number.isFinite(file.size)||file.size<=0||file.size>MAX_IMAGE_BYTES)return "INVALID_SIZE";
  return null;
 }
 function normalize(decoded){
  const raw=Array.isArray(decoded)?decoded:[decoded].filter(Boolean);
  const unique=[...new Set(raw.map(item=>item&& (item.rawValue||item.data)).filter(value=>typeof value==="string"&&value.length>0))];
  const oversizedCount=unique.filter(value=>value.length>MAX_PAYLOAD_LENGTH).length;
  const payloads=unique.filter(value=>value.length<=MAX_PAYLOAD_LENGTH).slice(0,MAX_CODES);
  return {ok:true,payloads,oversizedCount,skippedCount:Math.max(0,unique.length-payloads.length-oversizedCount),truncated:unique.length>MAX_CODES+oversizedCount};
 }
 async function decodeQrImageFile(file,environment){
  const env=environment||globalThis,issue=validateQrImageFile(file);
  if(issue)return {ok:false,error:issue};
  const nativeAvailable=typeof env.BarcodeDetector==="function";
  const jsDecoder=env.VIRIFIXOJsQR||env.jsQR;
  const jsAvailable=typeof jsDecoder==="function";
  if(typeof env.createImageBitmap!=="function")return {ok:false,error:"UNSUPPORTED_BROWSER"};
  let bitmap;
  try{
   bitmap=await env.createImageBitmap(file);
   const width=Number(bitmap&&bitmap.width),height=Number(bitmap&&bitmap.height);
   if(!Number.isSafeInteger(width)||!Number.isSafeInteger(height)||width<1||height<1||width*height>MAX_IMAGE_PIXELS)
    return {ok:false,error:"IMAGE_DIMENSIONS_TOO_LARGE"};
   if(!nativeAvailable&&!jsAvailable)return {ok:false,error:"UNSUPPORTED_BROWSER"};
   if(nativeAvailable){
    try{
     const detector=new env.BarcodeDetector({formats:["qr_code"]});
     const nativeResult=normalize(await detector.detect(bitmap));
     if(nativeResult.payloads.length||!jsAvailable)return nativeResult;
    }catch(error){if(!jsAvailable)return {ok:false,error:"DECODE_FAILED"};}
   }
   if(jsAvailable){
    if(typeof env.document?.createElement!=="function")return {ok:false,error:"CANVAS_UNAVAILABLE"};
    const canvas=env.document.createElement("canvas");canvas.width=width;canvas.height=height;
    const context=canvas.getContext("2d",{willReadFrequently:true});if(!context)return {ok:false,error:"CANVAS_UNAVAILABLE"};
    context.drawImage(bitmap,0,0,width,height);
    const pixels=context.getImageData(0,0,width,height);
    return normalize(jsDecoder(pixels.data,width,height,{inversionAttempts:"attemptBoth"}));
   }
   return {ok:false,error:"UNSUPPORTED_BROWSER"};
  }catch(error){
   return {ok:false,error:error&&error.name==="SecurityError"?"IMAGE_READ_BLOCKED":"DECODE_FAILED"};
  }finally{if(bitmap&&typeof bitmap.close==="function")bitmap.close();}
 }
 return {MAX_IMAGE_BYTES,MAX_PAYLOAD_LENGTH,MAX_CODES,MAX_IMAGE_PIXELS,validateQrImageFile,decodeQrImageFile};
});
