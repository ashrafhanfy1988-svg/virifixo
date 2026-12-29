"use strict";
(function attach(root, factory) {
  const dependencies = typeof module === "object" && module.exports
    ? { safeLink: require("./safelink-analyzer.js"), qr: require("./qr-shield.js"), document: require("./document-verification/engine.js") }
    : { safeLink: root.VIRIFIXOSafeLinkAnalyzer, qr: root.VIRIFIXOQrShield, document: root.VIRIFIXODocumentVerification };
  const api = factory(dependencies);
  if (typeof module === "object" && module.exports) module.exports = api;
  if (root) root.VIRIFIXOEngineRegistry = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function createRegistry(deps) {
  function entry(id, engine, status, summary, evidence, limitations) {
    return { id, engine, status, summary, evidence: evidence || {}, limitations: limitations || [] };
  }
  function runSafeLink(url) {
    if (!url) return entry("safe_link","VIRIFIXO local SafeLink","NOT_TESTED","No URL was supplied.",{},[]);
    if (!deps.safeLink || typeof deps.safeLink.analyze !== "function") return entry("safe_link","VIRIFIXO local SafeLink","ERROR","SafeLink analyzer is unavailable.",{},[]);
    try {
      const result=deps.safeLink.analyze(url);
      const status=result.verdict==="HIGH_RISK"?"HIGH_RISK_INDICATORS":result.verdict==="REVIEW"?"REVIEW_REQUIRED":"NO_OBVIOUS_FLAGS";
      return entry("safe_link","VIRIFIXO local SafeLink",status,result.message,{hostname:result.hostname,indicatorScore:result.score,flags:result.flags},result.limitations||[]);
    } catch(error) { return entry("safe_link","VIRIFIXO local SafeLink","ERROR",error.message||"URL could not be analyzed.",{},[]); }
  }
  function runQr(payload) {
    if(typeof payload!=="string"||!payload.trim())return entry("qr_shield","VIRIFIXO local QR Shield","NOT_TESTED","No decoded QR payload was supplied.",{},[]);
    if(!deps.qr||typeof deps.qr.analyzePayload!=="function")return entry("qr_shield","VIRIFIXO local QR Shield","ERROR","QR analyzer is unavailable.",{},[]);
    try {
      const result=deps.qr.analyzePayload(payload);
      const status=["BLOCK","HIGH_RISK"].includes(result.verdict)?"HIGH_RISK_INDICATORS":["CAUTION","SENSITIVE"].includes(result.verdict)?"REVIEW_REQUIRED":result.verdict==="REVIEW"?"INCONCLUSIVE":["INVALID","REJECTED"].includes(result.verdict)?"ERROR":"NO_OBVIOUS_FLAGS";
      return entry("qr_shield","VIRIFIXO local QR Shield",status,"Local QR payload indicators only; no destination was opened.",{type:result.type||"UNKNOWN",verdict:result.verdict||"UNKNOWN",host:result.host||null,indicators:result.indicators||[]},["No DNS, reputation, malware, certificate, or page-content check was performed."]);
    } catch(error) { return entry("qr_shield","VIRIFIXO local QR Shield","ERROR",error.message||"QR payload could not be analyzed.",{},[]); }
  }
  function runDocument(documentInput) {
    if(!documentInput)return entry("document_verification","VIRIFIXO Document Verification","NOT_TESTED","No document review input was supplied.",{},[]);
    if(!deps.document||typeof deps.document.buildReport!=="function")return entry("document_verification","VIRIFIXO Document Verification","ERROR","Document verification engine is unavailable.",{},[]);
    try {
      const report=deps.document.buildReport(documentInput);
      return entry("document_verification","VIRIFIXO Document Verification",report.outcome,report.nextAction,{checks:report.checks},report.limitations||[]);
    } catch(error) { return entry("document_verification","VIRIFIXO Document Verification","ERROR",error.message||"Document review failed.",{},[]); }
  }
  function buildReport(input={}) {
    const scope=typeof input.scope==="string"?input.scope:"all";
    const includeAll=scope==="all";
    const checks=[];
    if(includeAll||scope==="safelink")checks.push(runSafeLink(input.url));
    if(includeAll||scope==="qr"||scope==="qrImage")checks.push(runQr(input.qrPayload));
    if(includeAll||scope==="document")checks.push(runDocument(input.document));
    if(includeAll||["media","youtube"].includes(scope)){
      checks.push(
        entry("ai_media_detection","AI media detector","NOT_TESTED","No AI image/video detector is connected.",{},["No image or video AI-generation/manipulation model is connected."]),
        entry("malware_scan","Malware scanner","NOT_TESTED","No malware-scanning engine is connected.",{},["No antivirus or malware-scanning engine is connected."]),
        entry("c2pa_provenance","C2PA provenance validator","NOT_TESTED","No C2PA manifest or signature validation was performed.",{},["No C2PA manifest or signature validation was performed."])
      );
    }
    if(scope==="safelink")checks.push(entry("malware_scan","Malware scanner","NOT_TESTED","No destination malware scan was performed.",{},["No antivirus or destination-content scanning engine is connected."]));
    if(!checks.length)return {schemaVersion:"1.0",product:"VIRIFIXO",generatedAt:new Date().toISOString(),outcome:"NOT_TESTED",checks:[],limitations:["No checks were selected for this report scope."]};
    return {schemaVersion:"1.0",product:"VIRIFIXO",scope,generatedAt:new Date().toISOString(),outcome:checks.some(x=>["HIGH_RISK_INDICATORS","ACTION_REQUIRED","REVIEW_REQUIRED"].includes(x.status))?"REVIEW_REQUIRED":checks.some(x=>x.status==="ERROR")?"INCOMPLETE":checks.every(x=>x.status==="NOT_TESTED")?"NOT_TESTED":"PARTIAL_REVIEW",checks,limitations:["A result applies only to the exact input and checks listed in this report.","No obvious indicators is not proof that a link, file, or media item is safe or authentic.","AI detection and malware scanning remain NOT_TESTED until their respective engines are connected and validated. C2PA status is reported separately in its dedicated check."]};
  }
  function applyC2paResult(report,result) {
    if(!report||!Array.isArray(report.checks))return report;
    const allowed=new Set(["NO_MANIFEST_FOUND","MANIFEST_VALID_TRUST_UNCHECKED","MANIFEST_TRUSTED","MANIFEST_PRESENT_UNTRUSTED","MANIFEST_PRESENT_UNVERIFIED","MANIFEST_INVALID","UNSUPPORTED_FORMAT","LIMIT_EXCEEDED","ERROR"]);
    const status=allowed.has(result&&result.status)?result.status:"ERROR";
    const summaries={
      NO_MANIFEST_FOUND:"No C2PA Content Credentials manifest was found in this file.",
      MANIFEST_VALID_TRUST_UNCHECKED:"C2PA manifest found; cryptographic integrity checks passed. Signer trust was not checked.",
      MANIFEST_TRUSTED:"C2PA manifest passed validation and chains to a configured trusted signer.",
      MANIFEST_PRESENT_UNTRUSTED:"C2PA manifest found, but the signing credential is not trusted or is no longer valid.",
      MANIFEST_PRESENT_UNVERIFIED:"C2PA manifest found, but a conclusive validation state is unavailable.",
      MANIFEST_INVALID:"C2PA validation reported manifest or integrity failures.",
      UNSUPPORTED_FORMAT:"This file format is not enabled for the local C2PA prototype.",
      LIMIT_EXCEEDED:"The file exceeds the local C2PA analysis size limit.",
      ERROR:"C2PA validation could not be completed."
    };
    const item=entry("c2pa_provenance","CAI C2PA Web SDK",status,(result&&result.summary)||summaries[status],result&&result.evidence||{},result&&result.limitations||[]);
    const index=report.checks.findIndex(x=>x.id==="c2pa_provenance");
    if(index>=0)report.checks[index]=item;else report.checks.push(item);
    report.outcome=report.checks.some(x=>["HIGH_RISK_INDICATORS","ACTION_REQUIRED","REVIEW_REQUIRED","MANIFEST_INVALID","MANIFEST_PRESENT_UNTRUSTED"].includes(x.status))?"REVIEW_REQUIRED":report.checks.some(x=>x.status==="ERROR")?"INCOMPLETE":report.checks.every(x=>x.status==="NOT_TESTED")?"NOT_TESTED":"PARTIAL_REVIEW";
    report.generatedAt=new Date().toISOString();
    return report;
  }
  return Object.freeze({buildReport,runSafeLink,runQr,runDocument,applyC2paResult});
});
