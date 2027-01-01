"use strict";
(function attach(root,factory){
 const api=factory();
 if(typeof module==="object"&&module.exports)module.exports=api;
 if(root)root.VIRIFIXOQrSafeLinkBridge=api;
})(typeof globalThis!=="undefined"?globalThis:this,function(){
 const RANK={NO_OBVIOUS_FLAGS:0,REVIEW:1,CAUTION:2,SENSITIVE:2,HIGH_RISK:3,BLOCK:4};
 function analyze(payload,qrAnalyzer,safeLinkAnalyzer){
  if(!qrAnalyzer||typeof qrAnalyzer.analyzePayload!=="function")throw new Error("QR Shield analyzer is unavailable.");
  const qr=qrAnalyzer.analyzePayload(payload);
  const isWebUrl=!!(qr&&qr.ok&&qr.type==="WEB_URL");
  let safeLink=null,safeLinkError=null,combinedVerdict=qr&&qr.verdict||"REVIEW";
  if(isWebUrl){
   if(!safeLinkAnalyzer||typeof safeLinkAnalyzer.analyze!=="function"){
    safeLinkError="SafeLink local analyzer is unavailable.";
    combinedVerdict="REVIEW";
   }else{
    try{safeLink=safeLinkAnalyzer.analyze(payload);}
    catch(error){safeLinkError=error&&error.message||"SafeLink rejected the extracted URL.";}
    const qrIndicators=Array.isArray(qr.indicators)?qr.indicators:[];
    const genericOnly=qrIndicators.length===1&&/^A web URL was identified\./i.test(qrIndicators[0]);
    const qrVerdict=genericOnly&&qr.verdict==="REVIEW"?"NO_OBVIOUS_FLAGS":qr.verdict;
    if(safeLink){
     combinedVerdict=(RANK[qrVerdict]||0)>=(RANK[safeLink.verdict]||0)?qrVerdict:safeLink.verdict;
     if(qrVerdict==="NO_OBVIOUS_FLAGS"&&safeLink.flags.length>0&&combinedVerdict==="NO_OBVIOUS_FLAGS")combinedVerdict="REVIEW";
    }else{
     // A QR-only result must never look clear when the required local SafeLink
     // pass did not complete. Preserve stronger QR warnings, otherwise review.
     combinedVerdict=(RANK[qrVerdict]||0)>RANK.REVIEW?qrVerdict:"REVIEW";
    }
   }
  }
  return {
   qr,safeLink,safeLinkError,combinedVerdict,
   extractedUrlDomain:isWebUrl?(safeLink&&safeLink.hostname||qr.host||null):null,
   externalReputation:{status:"NOT_CONNECTED",performed:false,provider:null,
    message:"External reputation checking is not connected. No external reputation request was made."}
  };
 }
 return {analyze};
});
