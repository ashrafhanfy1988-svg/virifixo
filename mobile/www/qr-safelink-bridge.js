"use strict";
(function attach(root,factory){
 const api=factory();
 if(typeof module==="object"&&module.exports)module.exports=api;
 if(root)root.VIRIFIXOQrSafeLinkBridge=api;
})(typeof globalThis!=="undefined"?globalThis:this,function(){
 const RANK={NO_OBVIOUS_FLAGS:0,REVIEW:1,CAUTION:2,SENSITIVE:2,HIGH_RISK:3,BLOCK:4};
 const KNOWN_VERDICTS=new Set(Object.keys(RANK));
 function normalizedVerdict(value){return KNOWN_VERDICTS.has(value)?value:"REVIEW";}
 function analyze(payload,qrAnalyzer,safeLinkAnalyzer){
  if(!qrAnalyzer||typeof qrAnalyzer.analyzePayload!=="function")throw new Error("QR Shield analyzer is unavailable.");
  const qr=qrAnalyzer.analyzePayload(payload);
  if(!qr||typeof qr!=="object")throw new Error("QR Shield returned an invalid result.");
  const isWebUrl=!!(qr.ok&&["HTTPS_URL","HTTP_URL","WEB_URL"].includes(qr.type));
  let safeLink=null,safeLinkError=null,combinedVerdict=normalizedVerdict(qr.verdict);
  if(isWebUrl){
   if(!safeLinkAnalyzer||typeof safeLinkAnalyzer.analyze!=="function"){
    safeLinkError="SafeLink local analyzer is unavailable.";
    const qrUnavailableVerdict=normalizedVerdict(qr.verdict);
    combinedVerdict=RANK[qrUnavailableVerdict]>RANK.REVIEW?qrUnavailableVerdict:"REVIEW";
   }else{
    try{
     const candidate=safeLinkAnalyzer.analyze(payload);
     if(!candidate||typeof candidate!=="object"||!KNOWN_VERDICTS.has(candidate.verdict)||
        !Array.isArray(candidate.flags)||!Array.isArray(candidate.limitations)){
      throw new Error("SafeLink returned an incomplete or invalid result.");
     }
     safeLink=candidate;
    }catch(error){
     safeLinkError=error&&error.message||"SafeLink rejected the extracted URL.";
    }
    if(!safeLink){
     const qrFailureVerdict=normalizedVerdict(qr.verdict);
     combinedVerdict=RANK[qrFailureVerdict]>RANK.REVIEW?qrFailureVerdict:"REVIEW";
    }else{
     const qrIndicators=Array.isArray(qr.indicators)?qr.indicators:[];
     const genericOnly=qrIndicators.length===1&&
      /^(?:A web URL was identified\.|تم التعرف على رابط ويب، لكن لم يتم فحص سمعته أو محتوى وجهته)/i.test(qrIndicators[0]);
     const qrVerdict=genericOnly&&qr.verdict==="REVIEW"?"NO_OBVIOUS_FLAGS":normalizedVerdict(qr.verdict);
     let safeVerdict=normalizedVerdict(safeLink.verdict);
     if(safeVerdict==="NO_OBVIOUS_FLAGS"&&safeLink.flags.length>0)safeVerdict="REVIEW";
     combinedVerdict=RANK[qrVerdict]>=RANK[safeVerdict]?qrVerdict:safeVerdict;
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
