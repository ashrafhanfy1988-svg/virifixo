"use strict";
(function attach(root){
  const MAX_FILE_BYTES=64*1024*1024;
  const SUPPORTED_MIME_TYPES=new Set(["image/jpeg","image/png","image/webp","video/mp4","video/quicktime"]);
  let sdkPromise=null;

  function extractManifestEvidence(store){
    const manifests=store&&store.manifests&&typeof store.manifests==="object"?store.manifests:{};
    const activeId=store&&(store.active_manifest||store.activeManifest)||"";
    const active=activeId&&manifests[activeId]&&typeof manifests[activeId]==="object"?manifests[activeId]:null;
    if(!active)return {activeManifest:activeId?String(activeId).slice(0,160):null};
    const signature=active.signature_info||active.signatureInfo||{};
    const assertions=Array.isArray(active.assertions)?active.assertions:[];
    const actionsAssertion=assertions.find(item=>item&&(item.label==="c2pa.actions"));
    const actionData=actionsAssertion&&actionsAssertion.data;
    const actions=actionData&&Array.isArray(actionData.actions)?actionData.actions:[];
    const actionSummary=actions.slice(0,8).map(item=>{
      if(!item||typeof item!=="object")return null;
      const action=typeof item.action==="string"?item.action:"";
      const software=item.softwareAgent&&typeof item.softwareAgent==="object"?(item.softwareAgent.name||item.softwareAgent.value||""):"";
      const when=typeof item.when==="string"?item.when:"";
      return {action:action.slice(0,120),softwareAgent:String(software).slice(0,120),when:when.slice(0,64)};
    }).filter(Boolean);
    return {
      activeManifest:String(activeId).slice(0,160),
      manifestTitle:typeof active.title==="string"?active.title.slice(0,200):null,
      claimGenerator:typeof active.claim_generator==="string"?active.claim_generator.slice(0,200):null,
      signature:{algorithm:typeof signature.alg==="string"?signature.alg.slice(0,40):null,issuer:typeof signature.issuer==="string"?signature.issuer.slice(0,300):null,signedAt:typeof signature.time==="string"?signature.time.slice(0,64):null},
      actions:actionSummary
    };
  }

  function summarizeManifestStore(store){
    if(!store)return {status:"NO_EMBEDDED_MANIFEST_FOUND",summary:"No embedded C2PA manifest store was returned for this file; remote manifest fetching was disabled.",evidence:{manifestCount:0},limitations:["No embedded manifest is not proof of authenticity, originality or absence of AI manipulation."]};
    const state=store.validation_state||store.validationState||null;
    const activeResults=store&&(store.validation_results||store.validationResults);
    const failures=activeResults&&activeResults.activeManifest&&Array.isArray(activeResults.activeManifest.failure)?activeResults.activeManifest.failure:[];
    const legacy=store&&Array.isArray(store.validation_status)?store.validation_status:[];
    const failureCodes=[...failures,...legacy].map(item=>typeof item==="string"?item:item&&item.code).filter(Boolean).slice(0,12);
    const trustFailure=failureCodes.some(code=>/signingCredential\.(untrusted|expired|revoked)/i.test(code));
    const nonTrustFailure=failureCodes.some(code=>!/signingCredential\.(untrusted|expired|revoked)/i.test(code));
    const manifestCount=store.manifests&&typeof store.manifests==="object"?Object.keys(store.manifests).length:0;
    const manifestEvidence=extractManifestEvidence(store);
    if(manifestCount===0)return {status:"NO_EMBEDDED_MANIFEST_FOUND",summary:"No embedded C2PA Content Credentials manifest was found in this file; remote manifest fetching was disabled.",evidence:{validationState:state||"UNAVAILABLE",manifestCount},limitations:["No embedded manifest found does not prove authenticity, originality or absence of AI manipulation."]};
    if(state==="Invalid"||nonTrustFailure)return {status:"MANIFEST_INVALID",summary:"C2PA validation reported manifest or cryptographic integrity failures.",evidence:{validationState:state||"Invalid",manifestCount,failureCodes,...manifestEvidence},limitations:["A failed C2PA validation is a provenance warning; it does not by itself identify who modified the file."]};
    if(trustFailure)return {status:"MANIFEST_PRESENT_UNTRUSTED",summary:"C2PA manifest integrity checks passed, but its signing credential is not trusted or is no longer valid.",evidence:{validationState:state||"Valid",manifestCount,failureCodes,...manifestEvidence},limitations:["Signer trust depends on the configured trust list and certificate status."]};
    if(state==="Trusted")return {status:"MANIFEST_TRUSTED",summary:"C2PA manifest passed validation and chains to a configured trusted signer.",evidence:{validationState:state,manifestCount,...manifestEvidence},limitations:["A trusted provenance signature does not prove that the depicted scene is factually true or that the media contains no AI-generated elements."]};
    if(state==="Valid")return {status:"MANIFEST_VALID_TRUST_UNCHECKED",summary:"C2PA manifest found; cryptographic integrity checks passed. Signer trust was intentionally not checked.",evidence:{validationState:state,manifestCount,...manifestEvidence},limitations:["No online trust-list, certificate revocation or OCSP lookup was performed.","A valid C2PA manifest does not prove that the depicted scene is true or that AI was not used."]};
    return {status:"MANIFEST_PRESENT_UNVERIFIED",summary:"C2PA manifest found, but the SDK did not provide a conclusive validation state.",evidence:{validationState:state||"UNAVAILABLE",manifestCount,failureCodes,...manifestEvidence},limitations:["The manifest was found, but a verified integrity or signer-trust conclusion is unavailable."]};
  }

  async function loadSdk(){
    if(!root.document)throw new Error("C2PA is available only inside the VIRIFIXO app.");
    if(!root.isSecureContext)throw new Error("A secure HTTPS app context is required for C2PA validation.");
    if(!root.Worker||!root.WebAssembly)throw new Error("This device does not support the local C2PA worker and WebAssembly runtime.");
    if(!sdkPromise){
      sdkPromise=(async()=>{
        const sdkUrl=new URL("./vendor/c2pa/c2pa-web.js",root.document.baseURI);
        const wasmUrl=new URL("./vendor/c2pa/c2pa_bg.wasm",root.document.baseURI);
        const workerUrl=new URL("./vendor/c2pa/c2pa_worker.js",root.document.baseURI);
        const sdk=await import(sdkUrl.href);
        const c2pa=await sdk.createC2pa({wasmSrc:wasmUrl.href,workerSrc:workerUrl});
        return {sdk,c2pa};
      })().catch(error=>{sdkPromise=null;throw error;});
    }
    return sdkPromise;
  }

  async function analyze(file){
    const checkedAt=new Date().toISOString();
    if(!file||typeof file.arrayBuffer!=="function")return {status:"ERROR",checkedAt,summary:"No readable local file was supplied.",limitations:["No C2PA check was performed."]};
    if(!SUPPORTED_MIME_TYPES.has(String(file.type||"").toLowerCase()))return {status:"UNSUPPORTED_FORMAT",checkedAt,summary:"This file format is not enabled for the local C2PA prototype.",evidence:{mimeType:file.type||"unknown"},limitations:["C2PA support is currently limited to JPEG, PNG, WebP, MP4 and QuickTime files."]};
    if(!Number.isFinite(file.size)||file.size>MAX_FILE_BYTES)return {status:"LIMIT_EXCEEDED",checkedAt,summary:"The file exceeds the local C2PA analysis size limit.",evidence:{maxBytes:MAX_FILE_BYTES},limitations:["The file was not read by the C2PA engine."]};
    let reader=null;
    try{
      const {sdk,c2pa}=await loadSdk();
      const context=new sdk.Context({verify:{verifyAfterReading:true,verifyTrust:false,verifyTimestampTrust:false,remoteManifestFetch:false,ocspFetch:false}});
      reader=await sdk.Reader.fromBlob(c2pa,file.type,file,context);
      if(!reader)return {status:"NO_EMBEDDED_MANIFEST_FOUND",checkedAt,summary:"No embedded C2PA Content Credentials manifest was found in this file; remote manifest fetching was disabled.",evidence:{mimeType:file.type,fileSizeBytes:file.size},limitations:["No embedded manifest found does not prove authenticity, originality or absence of AI manipulation.","The original file remained on this device; remote manifest and OCSP network lookups were disabled."]};
      const store=await reader.manifestStore();
      const result=summarizeManifestStore(store);
      result.checkedAt=checkedAt;
      result.evidence={...(result.evidence||{}),mimeType:file.type,fileSizeBytes:file.size,processing:"local WebAssembly worker"};
      result.limitations=[...(result.limitations||[]),"The original media file was not uploaded. Remote manifest fetching and OCSP lookups were disabled."];
      return result;
    }catch(error){
      const message=String(error&&error.message||error||"C2PA error");
      return {status:"ERROR",checkedAt,summary:"C2PA validation could not be completed.",evidence:{error:message.slice(0,240),mimeType:file.type,fileSizeBytes:file.size},limitations:["The file's provenance remains unverified; an SDK or format error is not a clean result.","No media upload was performed."]};
    }finally{
      if(reader){try{await reader.free();}catch{}}
    }
  }

  function dispose(){
    if(!sdkPromise)return;
    const current=sdkPromise;sdkPromise=null;
    current.then(runtime=>runtime.c2pa.dispose()).catch(()=>{});
  }
  if(root.addEventListener)root.addEventListener("pagehide",dispose);
  root.VIRIFIXOC2PA=Object.freeze({analyze,dispose,maxFileBytes:MAX_FILE_BYTES,supportedMimeTypes:Object.freeze([...SUPPORTED_MIME_TYPES])});
  root.VIRIFIXOC2PAInternals=Object.freeze({summarizeManifestStore,extractManifestEvidence,MAX_FILE_BYTES,SUPPORTED_MIME_TYPES:[...SUPPORTED_MIME_TYPES]});
})(typeof window!=="undefined"?window:globalThis);
