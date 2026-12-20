"use strict";
(function(root,factory){
 const api=factory();
 if(typeof module==="object"&&module.exports)module.exports=api;
 if(root)root.VIRIFIXOTrustGate=api;
})(typeof globalThis!=="undefined"?globalThis:this,function(){
 const MAX_FILE_BYTES=100*1024*1024;
 async function reviewUrl(input){
  if(typeof input!=="string"||!input.trim())return{ok:false,error:"Enter a URL to review."};
  if(!globalThis.VIRIFIXOSafeLink||typeof globalThis.VIRIFIXOSafeLink.analyzeUrl!=="function")
   return{ok:false,error:"SafeLink engine is unavailable."};
  const r=globalThis.VIRIFIXOSafeLink.analyzeUrl(input);
  if(!r.ok)return r;
  return{ok:true,kind:"pre_click",verdict:r.verdict,hostname:r.hostname,normalizedUrl:r.normalizedUrl,
   signals:r.flags,redirectStatus:r.redirectStatus,reputationStatus:r.reputationStatus,
   checks:[{name:"URL structure",status:"performed"},{name:"Redirect destination",status:"not_performed"},{name:"External reputation",status:"not_connected"},{name:"Malware scan",status:"not_performed"}],
   message:r.message,limitations:r.limitations};
 }
 async function fingerprintFile(file){
  if(!file||typeof file.arrayBuffer!=="function")return{ok:false,error:"Choose a readable file."};
  if(!Number.isFinite(file.size)||file.size<0)return{ok:false,error:"File size is unavailable."};
  if(file.size>MAX_FILE_BYTES)return{ok:false,error:"File exceeds the 100 MB prototype limit."};
  if(!globalThis.crypto?.subtle)return{ok:false,error:"Secure SHA-256 is unavailable in this environment."};
  const bytes=await file.arrayBuffer();
  if(bytes.byteLength>MAX_FILE_BYTES)return{ok:false,error:"File exceeds the 100 MB prototype limit."};
  const digest=await globalThis.crypto.subtle.digest("SHA-256",bytes);
  const sha256=Array.from(new Uint8Array(digest),b=>b.toString(16).padStart(2,"0")).join("");
  return{ok:true,kind:"pre_upload",name:String(file.name||"unnamed file").slice(0,255),
   sizeBytes:file.size,mimeType:String(file.type||"unknown").slice(0,120),sha256,
   checks:[{name:"SHA-256 fingerprint",status:"performed"},{name:"Metadata review",status:"basic_properties_only"},{name:"File structure validation",status:"not_performed"},{name:"Malware scan",status:"not_performed"}],
   verdict:"NOT_SECURITY_SCANNED",
   message:"A local fingerprint was created. This file has NOT been scanned for malware and is not certified safe.",
   limitations:["The original file was not uploaded or executed.","A hash identifies exact bytes; it does not prove authenticity or safety.","No antivirus or malware-scanning engine is connected."]};
 }
 return{reviewUrl,fingerprintFile,MAX_FILE_BYTES};
});
