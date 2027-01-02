"use strict";
(function attach(root,factory){
 const api=factory();
 if(typeof module==="object"&&module.exports)module.exports=api;
 if(root)root.VIRIFIXODetectraCore=api;
})(typeof globalThis!=="undefined"?globalThis:this,function(){
 const MODEL_SHA256="1414b9aafaa01a644ed706224973f09b53a1388282104409862df9893b1b962b";
 const MODEL_URL="https://huggingface.co/TensorFold/detectra-v1/resolve/d8709d3c39aa69ab862748badce0d4a06e90bf4c/model.onnx";
 const SIZE=384,THRESHOLD=0.65;
 const MEAN=[0.485,0.456,0.406],STD=[0.229,0.224,0.225];
 function normalizeRgbData(rgba){
  if(!rgba||rgba.length!==SIZE*SIZE*4)throw new Error("Expected a 384x384 RGBA image buffer.");
  const output=new Float32Array(3*SIZE*SIZE);
  for(let i=0,p=0;i<SIZE*SIZE;i++,p+=4){
   output[i]=(rgba[p]/255-MEAN[0])/STD[0];
   output[SIZE*SIZE+i]=(rgba[p+1]/255-MEAN[1])/STD[1];
   output[2*SIZE*SIZE+i]=(rgba[p+2]/255-MEAN[2])/STD[2];
  }
  return output;
 }
 function scoreToVerdict(probability){
  if(!Number.isFinite(probability)||probability<0||probability>1)return {status:"INVALID_SCORE",probability:null};
  if(probability>=THRESHOLD)return {status:"AI_LIKELY_MODEL_SIGNAL",probability,threshold:THRESHOLD,lowSignalThreshold:0.35};
  if(probability<=0.35)return {status:"NO_STRONG_AI_SIGNAL",probability,threshold:THRESHOLD,lowSignalThreshold:0.35};
  return {status:"INCONCLUSIVE",probability,threshold:THRESHOLD,lowSignalThreshold:0.35};
 }
 async function sha256Hex(bytes){
  const digest=await crypto.subtle.digest("SHA-256",bytes);
  return Array.from(new Uint8Array(digest),b=>b.toString(16).padStart(2,"0")).join("");
 }
 return {MODEL_SHA256,MODEL_URL,SIZE,THRESHOLD,normalizeRgbData,scoreToVerdict,sha256Hex};
});
