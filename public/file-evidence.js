"use strict";
(function(root,factory){
  const api=factory();
  if(typeof module==="object"&&module.exports) module.exports=api;
  if(root) root.VIRIFIXOFileEvidence=api;
})(typeof globalThis!=="undefined"?globalThis:this,function(){
  const MAX_BYTES=100*1024*1024;
  async function sha256(file,cryptoProvider,isSecureContext){
    if(!file||typeof file.size!=="number"||typeof file.arrayBuffer!=="function")
      return {status:"NOT_CHECKED",value:"A readable file was not supplied."};
    if(file.size>MAX_BYTES)
      return {status:"NOT_CALCULATED",value:"File exceeds the 100 MB local hashing limit."};
    if(isSecureContext===false||!cryptoProvider||!cryptoProvider.subtle||typeof cryptoProvider.subtle.digest!=="function")
      return {status:"NOT_AVAILABLE",value:"Web Crypto SHA-256 is unavailable in this browser context."};
    try{
      const digest=await cryptoProvider.subtle.digest("SHA-256",await file.arrayBuffer());
      const hex=Array.from(new Uint8Array(digest),byte=>byte.toString(16).padStart(2,"0")).join("");
      return {status:"CALCULATED",value:hex,algorithm:"SHA-256",scope:"exact selected file bytes"};
    }catch(_){
      return {status:"ERROR",value:"SHA-256 calculation failed in this browser."};
    }
  }
  return {sha256,MAX_BYTES};
});