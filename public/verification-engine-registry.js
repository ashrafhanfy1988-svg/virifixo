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
  const STATUSES=new Set(["CONFIRMED_THREAT","RISK_INDICATORS","NO_MATCH_IN_CHECKED_SOURCES","NO_OBVIOUS_FLAGS","INCONCLUSIVE","NOT_TESTED","NOT_CHECKED","ERROR"]);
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
      const status=r.verdict==="HIGH_RISK"?"RISK_INDICATORS":r.verdict==="REVIEW"?"RISK_INDICATORS":"NO_OBVIOUS_FLAGS";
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
      const status=["BLOCK","HIGH_RISK","CAUTION","SENSITIVE"].includes(r.verdict)?"RISK_INDICATORS":r.verdict==="REVIEW"?(r.type==="WEB_URL"?"INCONCLUSIVE":"RISK_INDICATORS"):r.verdict==="INVALID"||r.verdict==="REJECTED"?"NOT_CHECKED":"INCONCLUSIVE";
      return result("qr_payload","qr",status,"Local QR payload indicators only; no destination was opened.",{payloadType:r.type||"UNKNOWN",verdict:r.verdict||"UNKNOWN",host:r.host||null,indicators:r.indicators||[]},["No DNS, reputation, redirect, malware, certificate, or page-content check was performed.","Sensitive values such as tokens and passwords must not be copied into the report."]);
    }catch(e){return result("qr_payload","qr","ERROR",e.message||"QR payload analysis failed.");}
  }
  function notTested(id,domain,engine,why){
    return {id,domain,engineName:engine,engineVersion:null,status:"NOT_TESTED",summary:why,checkedAt:now(),inputScope:"not inspected",coverage:"none",evidence:{},limitations:[why],privacyMode:"local"};
  }
  function normalizeEngineResult(id,domain,candidate,fallback){
    if(candidate===undefined||candidate===null)return fallback;
    const invalid=()=>({id,domain,engineName:"Untrusted or invalid engine response",engineVersion:null,status:"ERROR",summary:"The verification engine returned incomplete or invalid evidence. No positive safety or authenticity conclusion was issued.",checkedAt:now(),inputScope:"unknown",coverage:"unknown",evidence:{},limitations:["Engine response failed the VIRIFIXO evidence contract."],privacyMode:"local"});
    if(typeof candidate!=="object"||Array.isArray(candidate))return invalid();
    const required=["engineName","status","summary","checkedAt","inputScope","coverage","evidence","limitations","privacyMode"];
    if(required.some(k=>!(k in candidate)))return invalid();
    if(!STATUSES.has(candidate.status)||typeof candidate.engineName!=="string"||!candidate.engineName.trim()||typeof candidate.summary!=="string"||!candidate.summary.trim())return invalid();
    if(typeof candidate.checkedAt!=="string"||!Number.isFinite(Date.parse(candidate.checkedAt)))return invalid();
    if(typeof candidate.inputScope!=="string"||typeof candidate.coverage!=="string"||!candidate.evidence||typeof candidate.evidence!=="object"||Array.isArray(candidate.evidence))return invalid();
    if(!Array.isArray(candidate.limitations)||candidate.limitations.some(x=>typeof x!=="string"))return invalid();
    if(!["local","local-model","external-consented"].includes(candidate.privacyMode))return invalid();
    if(["ERROR","NOT_CHECKED","NOT_TESTED"].includes(candidate.status)&&candidate.failureReason!==undefined&&typeof candidate.failureReason!=="string")return invalid();
    const normalized={id,domain,engineName:candidate.engineName,engineVersion:typeof candidate.engineVersion==="string"?candidate.engineVersion:null,status:candidate.status,summary:candidate.summary,checkedAt:candidate.checkedAt,inputScope:candidate.inputScope,coverage:candidate.coverage,evidence:candidate.evidence,limitations:candidate.limitations,privacyMode:candidate.privacyMode};
    if(typeof candidate.failureReason==="string"&&candidate.failureReason.trim())normalized.failureReason=candidate.failureReason;
    return normalized;
  }
  function buildReport(input={}){
    const supplied=input.engineResults&&typeof input.engineResults==="object"&&!Array.isArray(input.engineResults)?input.engineResults:{};
    const checks=[
      safeLink(input.url),
      qrShield(input.qrPayload),
      normalizeEngineResult("ai_image_detection","image_authenticity",supplied.ai_image_detection,notTested("ai_image_detection","image_authenticity","No validated image AI detector","No validated image AI detector has run on this input.")),
      normalizeEngineResult("image_manipulation","image_integrity",supplied.image_manipulation,notTested("image_manipulation","image_integrity","No validated image manipulation detector","No independent image manipulation detector has run on this input.")),
      normalizeEngineResult("ai_video_detection","video_authenticity",supplied.ai_video_detection,notTested("ai_video_detection","video_authenticity","No validated video AI detector","No validated video AI detector has run on this input.")),
      normalizeEngineResult("ai_audio_detection","audio_authenticity",supplied.ai_audio_detection,notTested("ai_audio_detection","audio_authenticity","No validated audio AI detector","No validated audio AI detector has run on this input.")),
      normalizeEngineResult("malware_scan","file_security",supplied.malware_scan,notTested("malware_scan","file_security","No antivirus engine","No antivirus engine has scanned the submitted file.")),
      normalizeEngineResult("c2pa_provenance","provenance",supplied.c2pa_provenance,notTested("c2pa_provenance","provenance","No C2PA validator","No C2PA manifest or signature validation was performed."))
    ];
    const media=checks.filter(c=>["ai_image_detection","image_manipulation","ai_video_detection","ai_audio_detection"].includes(c.id));
    const mediaRan=media.some(c=>!["NOT_TESTED","NOT_CHECKED"].includes(c.status));
    const mediaRisk=media.some(c=>["CONFIRMED_THREAT","RISK_INDICATORS"].includes(c.status));
    const aggregate=mediaRisk?"RISK_INDICATORS":mediaRan?"INCONCLUSIVE":"NOT_TESTED";
    checks.splice(2,0,{id:"ai_media_detection",domain:"media_authenticity",engineName:"VIRIFIXO media summary",engineVersion:"1.0.0",status:aggregate,summary:mediaRan?"Review the separate image, manipulation, video, and audio checks for their individual evidence.":"No validated image, manipulation, video, or audio AI detector has completed a check.",checkedAt:now(),inputScope:"see individual media checks",coverage:"see individual media checks",evidence:{childCheckIds:media.map(c=>c.id)},limitations:["This is an aggregate summary, not an additional detector."],privacyMode:"local"});
    const risk=checks.some(c=>["CONFIRMED_THREAT","RISK_INDICATORS"].includes(c.status));
    const incomplete=checks.some(c=>["NOT_TESTED","NOT_CHECKED","ERROR","INCONCLUSIVE"].includes(c.status));
    return {schemaVersion:"1.1.0",product:"VIRIFIXO",generatedAt:now(),recommendation:risk?"CAUTION":incomplete?"CHECKS_INCOMPLETE":"NO_OBVIOUS_FLAGS_IN_CHECKS_PERFORMED",checks,limitations:["A result applies only to the exact input and scope listed.","NO_OBVIOUS_FLAGS is not a guarantee of safety or authenticity.","No URL destination was opened and no external reputation service was contacted by the local URL/QR analyzers.","Each media, malware, and provenance conclusion requires its own validated engine evidence."]};
  }
  return Object.freeze({buildReport,safeLink,qrShield,normalizeEngineResult});
});
