"use strict";
(function attach(root,factory){
 const api=factory();
 if(typeof module==="object"&&module.exports)module.exports=api;
 if(root)root.VIRIFIXOC2PAProvenance=api;
})(typeof globalThis!=="undefined"?globalThis:this,function(){
 const AI_SOURCE="http://cv.iptc.org/newscodes/digitalsourcetype/trainedAlgorithmicMedia";
 function summarizeManifestStore(store,embedded=true){
  if(!store||typeof store!=="object"||!store.manifests||typeof store.manifests!=="object"){
   return {status:"NO_CREDENTIALS_FOUND",manifestFound:false,embedded:!!embedded,aiDeclared:false,digitalSourceTypes:[],actions:[],ingredients:[],validationStatus:[]};
  }
  const activeLabel=store.active_manifest||null;
  const manifest=activeLabel?store.manifests[activeLabel]:null;
  if(!manifest){
   return {status:"NO_ACTIVE_MANIFEST",manifestFound:Object.keys(store.manifests).length>0,embedded:!!embedded,aiDeclared:false,digitalSourceTypes:[],actions:[],ingredients:[],validationStatus:[]};
  }
  const assertions=Array.isArray(manifest.assertions)?manifest.assertions:[];
  const actionAssertions=assertions.filter(a=>["c2pa.actions","c2pa.actions.v2"].includes(a?.label));
  const actions=actionAssertions.flatMap(a=>Array.isArray(a?.data?.actions)?a.data.actions:[]);
  const digitalSourceTypes=[...new Set(actions.map(a=>a?.digitalSourceType||a?.digital_source_type).filter(v=>typeof v==="string"&&v.length<512))];
  const aiDeclared=digitalSourceTypes.some(v=>v.toLowerCase()===AI_SOURCE.toLowerCase()||/trainedalgorithmicmedia/i.test(v));
  const rawState=String(store.validation_state||"UNKNOWN").toUpperCase();
  const status=["TRUSTED","VALID","INVALID"].includes(rawState)?rawState:"VALIDATION_STATE_UNAVAILABLE";
  const validationStatus=(Array.isArray(store.validation_status)?store.validation_status:[]).slice(0,30).map(v=>({
   code:String(v?.code||"UNKNOWN").slice(0,160),
   success:typeof v?.success==="boolean"?v.success:null,
   explanation:typeof v?.explanation==="string"?v.explanation.slice(0,500):""
  }));
  const signature=manifest.signature_info&&typeof manifest.signature_info==="object"?manifest.signature_info:{};
  const claimGenerator=typeof manifest.claim_generator==="string"?manifest.claim_generator.slice(0,200):"";
  const ingredients=(Array.isArray(manifest.ingredients)?manifest.ingredients:[]).slice(0,20).map(i=>({
   title:typeof i?.title==="string"?i.title.slice(0,160):"",
   relationship:typeof i?.relationship==="string"?i.relationship:"",
   digitalSourceType:typeof i?.digital_source_type==="string"?i.digital_source_type.slice(0,200):""
  }));
  return {
   status,manifestFound:true,embedded:!!embedded,activeManifest:activeLabel,
   title:typeof manifest.title==="string"?manifest.title.slice(0,160):"",
   claimGenerator,digitalSourceTypes,aiDeclared,
   actions:actions.slice(0,30).map(a=>({action:typeof a?.action==="string"?a.action.slice(0,120):"",description:typeof a?.description==="string"?a.description.slice(0,240):""})),
   ingredients,
   signature:{issuer:typeof signature.issuer==="string"?signature.issuer.slice(0,240):"",time:typeof signature.time==="string"?signature.time.slice(0,80):""},
   validationStatus
  };
 }
 return {summarizeManifestStore,AI_SOURCE};
});
