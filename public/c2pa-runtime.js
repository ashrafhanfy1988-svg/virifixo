"use strict";
window.VIRIFIXOC2PAReady=(async()=>{
 const {createC2pa,Reader,Context}=await import("https://cdn.jsdelivr.net/npm/@contentauth/c2pa-web@0.17.5/+esm");
 let runtimePromise;
 const AI_SOURCE="http://cv.iptc.org/newscodes/digitalsourcetype/trainedAlgorithmicMedia";
 function summarize(store,embedded){
  if(!store||!store.manifests||typeof store.manifests!=="object")return {status:"NO_EMBEDDED_CREDENTIALS",manifestFound:false,aiDeclared:false,digitalSourceTypes:[],validationStatus:[]};
  const label=store.active_manifest,manifest=label?store.manifests[label]:null;
  if(!manifest)return {status:"NO_ACTIVE_MANIFEST",manifestFound:false,aiDeclared:false,digitalSourceTypes:[],validationStatus:[]};
  const assertions=Array.isArray(manifest.assertions)?manifest.assertions:[];
  const actions=assertions.filter(a=>["c2pa.actions","c2pa.actions.v2"].includes(a?.label)).flatMap(a=>Array.isArray(a?.data?.actions)?a.data.actions:[]);
  const digitalSourceTypes=[...new Set(actions.map(a=>a?.digitalSourceType||a?.digital_source_type).filter(v=>typeof v==="string"&&v.length<512))];
  const state=String(store.validation_state||"UNKNOWN").toUpperCase();
  const signature=manifest.signature_info&&typeof manifest.signature_info==="object"?manifest.signature_info:{};
  return {
   status:["TRUSTED","VALID","INVALID"].includes(state)?state:"VALIDATION_STATE_UNAVAILABLE",
   manifestFound:true,embedded:!!embedded,
   aiDeclared:digitalSourceTypes.some(v=>v.toLowerCase()===AI_SOURCE.toLowerCase()||/trainedalgorithmicmedia/i.test(v)),
   digitalSourceTypes,
   claimGenerator:typeof manifest.claim_generator==="string"?manifest.claim_generator.slice(0,200):"",
   title:typeof manifest.title==="string"?manifest.title.slice(0,160):"",
   signature:{issuer:typeof signature.issuer==="string"?signature.issuer.slice(0,240):"",time:typeof signature.time==="string"?signature.time.slice(0,80):""},
   ingredients:(Array.isArray(manifest.ingredients)?manifest.ingredients:[]).slice(0,20).map(i=>typeof i?.title==="string"?i.title.slice(0,160):""),
   validationStatus:(Array.isArray(store.validation_status)?store.validation_status:[]).slice(0,30).map(v=>({code:String(v?.code||"UNKNOWN").slice(0,160),success:typeof v?.success==="boolean"?v.success:null,explanation:typeof v?.explanation==="string"?v.explanation.slice(0,300):""}))
  };
 }
 return {
  async inspect(file){
   if(!file||typeof file.arrayBuffer!=="function")return {status:"INVALID_INPUT",performed:false};
   if(!["image/jpeg","image/png"].includes(String(file.type||"").toLowerCase()))return {status:"UNSUPPORTED_FORMAT",performed:false};
   if(!Number.isFinite(file.size)||file.size>50*1024*1024)return {status:"FILE_TOO_LARGE",performed:false};
   let reader;
   try{
    if(!runtimePromise)runtimePromise=createC2pa({wasmSrc:"https://cdn.jsdelivr.net/npm/@contentauth/c2pa-web@0.17.5/dist/resources/c2pa_bg.wasm"});
    const c2pa=await runtimePromise;
    const context=new Context({verify:{verifyTrust:false,remoteManifestFetch:false}});
    reader=await Reader.fromBlob(c2pa,file.type,file,context);
    const embedded=typeof reader.isEmbedded==="function"?reader.isEmbedded():true;
    if(!embedded)return {status:"NO_EMBEDDED_CREDENTIALS",performed:true,manifestFound:false,aiDeclared:false,digitalSourceTypes:[]};
    return {...summarize(await reader.manifestStore(),embedded),performed:true,engine:"@contentauth/c2pa-web@0.17.5",scope:"LOCAL_EMBEDDED_JPEG_PNG_ONLY",remoteManifestFetch:false,trustVerification:false};
   }catch(error){return {status:"ANALYSIS_ERROR",performed:false,error:String(error?.message||"C2PA analysis failed").slice(0,300)};}
   finally{try{if(reader&&typeof reader.free==="function")await reader.free();}catch{}}
  }
 };
})();
