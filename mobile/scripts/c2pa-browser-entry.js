import { createC2pa, Reader, Context } from "@contentauth/c2pa-web";
import { summarizeManifestStore } from "../www/c2pa-provenance.js";

let runtimePromise;
async function runtime(){
 if(!runtimePromise)runtimePromise=createC2pa({wasmSrc:"https://cdn.jsdelivr.net/npm/@contentauth/c2pa-web@0.17.5/dist/resources/c2pa_bg.wasm"});
 return runtimePromise;
}
async function inspect(file){
 if(!file||typeof file.arrayBuffer!=="function")return {status:"INVALID_INPUT",performed:false};
 if(!["image/jpeg","image/png"].includes(String(file.type||"").toLowerCase()))return {status:"UNSUPPORTED_FORMAT",performed:false,scope:"JPEG_AND_PNG_IMAGES_ONLY"};
 if(!Number.isFinite(file.size)||file.size>50*1024*1024)return {status:"FILE_TOO_LARGE",performed:false,maxBytes:50*1024*1024};
 let reader;
 try{
  const c2pa=await runtime();
  const context=new Context({verify:{verifyTrust:false,remoteManifestFetch:false}});
  reader=await Reader.fromBlob(c2pa,file.type,file,context);
  const embedded=typeof reader.isEmbedded==="function"?reader.isEmbedded():true;
  if(!embedded)return {status:"NO_EMBEDDED_CREDENTIALS",performed:true,embedded:false,aiDeclared:false,digitalSourceTypes:[],validationStatus:[]};
  const store=await reader.manifestStore();
  return {...summarizeManifestStore(store,embedded),performed:true,engine:"@contentauth/c2pa-web",engineVersion:"0.17.5",scope:"LOCAL_EMBEDDED_C2PA_MANIFEST_ONLY",trustVerification:"DISABLED_NO_EXTERNAL_TRUST_LOOKUP"};
 }catch(error){
  return {status:"ANALYSIS_ERROR",performed:false,error:String(error&&error.message||"C2PA analysis failed").slice(0,300),scope:"LOCAL_EMBEDDED_C2PA_MANIFEST_ONLY"};
 }finally{
  try{if(reader&&typeof reader.free==="function")await reader.free();}catch{}
 }
}
window.VIRIFIXOC2PA={inspect};
