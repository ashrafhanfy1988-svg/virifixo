"use strict";
(function attach(root,factory){
 const api=factory();
 if(typeof module==="object"&&module.exports)module.exports=api;
 if(root)root.VIRIFIXOReportVerdicts=api;
})(typeof globalThis!=="undefined"?globalThis:this,function(){
 function values(lines,label){
  return (Array.isArray(lines)?lines:[])
   .filter(line=>new RegExp("^"+label+":","i").test(String(line)))
   .map(line=>String(line).slice(String(line).indexOf(":")+1).trim().toUpperCase())
   .filter(Boolean);
 }
 function collect(safeLinkLines,qrLines){
  const safeLink=values(safeLinkLines,"verdict");
  const qrCombined=values(qrLines,"combined qr/safelink verdict");
  // For WEB_URL QR reports, the decoder's generic REVIEW means only that a
  // URL was found. The combined result is authoritative after SafeLink runs.
  // For non-web QR payloads, no combined result exists, so retain QR verdict.
  const qr=qrCombined.length?qrCombined:values(qrLines,"verdict");
  return [...safeLink,...qr];
 }
 return {collect};
});
