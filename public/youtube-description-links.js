"use strict";
(function attach(root,factory){
 const api=factory();
 if(typeof module==="object"&&module.exports)module.exports=api;
 if(root)root.VIRIFIXOYouTubeDescriptionLinks=api;
})(typeof globalThis!=="undefined"?globalThis:this,function(){
 const URL_PATTERN=/https?:\/\/[^\s<>"']+/gi;
 const TRAILING=/[),.;!?\]}]+$/;
 function extract(description){
  if(typeof description!=="string"||!description)return [];
  const found=[],seen=new Set();
  for(const match of description.matchAll(URL_PATTERN)){
   const raw=match[0].replace(TRAILING,"");
   if(!raw||seen.has(raw))continue;
   seen.add(raw);found.push(raw);
   if(found.length>=20)break;
  }
  return found;
 }
 function analyze(description,analyzer){
  const safe=analyzer||(typeof globalThis!=="undefined"?globalThis.VIRIFIXOSafeLinkAnalyzer:null);
  if(!safe||typeof safe.analyze!=="function")return [];
  return extract(description).map(raw=>{
   try{
    const result=safe.analyze(raw);
    return {host:result.hostname||"UNKNOWN",verdict:result.verdict||"REVIEW",flags:Array.isArray(result.flags)?result.flags:[]};
   }catch(error){
    return {host:"UNPARSED",verdict:"REVIEW",flags:[{code:"URL_REJECTED",detail:error.message||"URL could not be analyzed."}]};
   }
  });
 }
 function toEvidence(description,analyzer){
  const links=analyze(description,analyzer);
  return {characterCount:typeof description==="string"?description.length:0,links,scope:"LOCAL_URL_TEXT_ONLY",rawDescriptionIncluded:false};
 }
 return {extract,analyze,toEvidence};
});
