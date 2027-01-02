"use strict";
(function attach(root,factory){
  const deps=typeof module==="object"&&module.exports
    ? {safeLink:require("./safelink-analyzer.js"),qr:require("./qr-shield.js")}
    : {safeLink:root.VIRIFIXOSafeLinkAnalyzer,qr:root.VIRIFIXOQrShield};
  const api=factory(deps);
  if(typeof module==="object"&&module.exports)module.exports=api;
  if(root)root.VIRIFIXOVerificationEngines=api;
})(typeof globalThis!=="undefined"?globalThis:this,function createRegistry(deps){
  const now=()=>new Date().toISOString();
  function result(id,domain,status,summary,evidence={},limitations=[],privacyMode="local",failureReason=null){
    const value={id,domain,engineName:"VIRIFIXO local analyzer",engineVersion:"1.0.0",status,summary,checkedAt:now(),inputScope:"submitted input only",coverage:"URL text or decoded QR payload only",evidence,limitations,privacyMode};
    if(failureReason)value.failureReason=failureReason;
    return value;
  }
  function safeLink(url){
    if(typeof url!=="string"||!url.trim())return result("url_phishing","url","NOT_CHECKED","No URL was supplied.");
    if(!deps.safeLink||typeof deps.safeLink.analyze!=="function")return result("url_phishing","url","ERROR","The local URL analyzer is unavailable.",{},["No URL analysis was completed."]);
    try{
      const r=deps.safeLink.analyze(url);
      const status=["HIGH_RISK","BLOCK","CAUTION","REVIEW","SENSITIVE"].includes(r.verdict)?"RISK_INDICATORS":r.verdict==="NO_OBVIOUS_FLAGS"?"NO_OBVIOUS_FLAGS":r.verdict==="INVALID"||r.verdict==="REJECTED"?"NOT_CHECKED":"INCONCLUSIVE";
      return result("url_phishing","url",status,r.message,{hostname:r.hostname||null,indicatorScore:r.score,indicators:r.flags||[]},r.limitations||[]);
    }catch(e){
      const message=String(e&&e.message||"");
      const rejected=/no longer than|Invalid URL|Only HTTP and HTTPS|Local, private, or special-purpose|embedded credentials/i.test(message);
      return rejected
        ?result("url_phishing","url","NOT_CHECKED","The URL was rejected by local input validation; no destination was contacted.",{},["No external request was made."],"local","URL_INPUT_REJECTED")
        :result("url_phishing","url","ERROR","The local URL analyzer failed; no security conclusion was issued.",{},["No external request was made."],"local","LOCAL_URL_ANALYZER_ERROR");
    }
  }
  function qrShield(payload){
    if(typeof payload!=="string"||!payload.trim())return result("qr_payload","qr","NOT_CHECKED","No decoded QR payload was supplied.");
    if(!deps.qr||typeof deps.qr.analyzePayload!=="function")return result("qr_payload","qr","ERROR","The local QR analyzer is unavailable.",{},["No QR payload analysis was completed."]);
    try{
      const r=deps.qr.analyzePayload(payload);
      const status=["BLOCK","HIGH_RISK","CAUTION","SENSITIVE"].includes(r.verdict)?"RISK_INDICATORS":r.verdict==="REVIEW"?"INCONCLUSIVE":r.verdict==="INVALID"||r.verdict==="REJECTED"?"NOT_CHECKED":r.verdict==="NO_OBVIOUS_FLAGS"?"NO_OBVIOUS_FLAGS":"INCONCLUSIVE";
      return result("qr_payload","qr",status,"Local QR payload indicators only; no destination was opened.",{payloadType:r.type||"UNKNOWN",verdict:r.verdict||"UNKNOWN",host:r.host||null,indicators:r.indicators||[]},["No DNS, reputation, redirect, malware, certificate, or page-content check was performed.","Sensitive values such as tokens and passwords must not be copied into the report."]);
    }catch(e){return result("qr_payload","qr","ERROR",e.message||"QR payload analysis failed.");}
  }
  function notTested(id,domain,engine,why){
    return {id,domain,engineName:engine,engineVersion:null,status:"NOT_TESTED",summary:why,checkedAt:now(),inputScope:"not inspected",coverage:"none",evidence:{},limitations:[why],privacyMode:"local",failureReason:"ENGINE_NOT_CONNECTED"};
  }
  function buildReport(input={}){
    const checks=[
      safeLink(input.url),
      qrShield(input.qrPayload),
      notTested("ai_media_detection","media_authenticity","No validated AI-media detector","No validated image, video, or audio AI detector is connected."),
      notTested("malware_scan","file_security","No antivirus engine","No antivirus engine has scanned the submitted file."),
      notTested("c2pa_provenance","provenance","No C2PA validator","No C2PA manifest or signature validation was performed.")
    ];
    const risk=checks.some(c=>c.status==="RISK_INDICATORS");
    const incomplete=checks.some(c=>["NOT_TESTED","NOT_CHECKED","ERROR"].includes(c.status));
    return {schemaVersion:"1.0.0",product:"VIRIFIXO",generatedAt:now(),recommendation:risk?"CAUTION":incomplete?"CHECKS_INCOMPLETE":"NO_OBVIOUS_FLAGS_IN_CHECKS_PERFORMED",checks,limitations:["A result applies only to the exact input and scope listed.","NO_OBVIOUS_FLAGS is not a guarantee of safety or authenticity.","No URL destination was opened and no external reputation service was contacted.","AI detection, malware scanning and C2PA validation remain untested until real engines are connected and validated."]};
  }
  return Object.freeze({buildReport,safeLink,qrShield});
});
