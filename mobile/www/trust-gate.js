"use strict";
(function(root,factory){
 const api=factory();
 if(typeof module==="object"&&module.exports)module.exports=api;
 if(root)root.VIRIFIXOTrustGate=api;
})(typeof globalThis!=="undefined"?globalThis:this,function(){
 const MAX_FILE_BYTES=100*1024*1024;
 async function reviewUrl(input){
  if(typeof input!=="string"||!input.trim())return{ok:false,error:"Enter a URL to review."};
  if(!globalThis.VIRIFIXOSafeLink||typeof globalThis.VIRIFIXOSafeLink.analyzeUrl!=="function")
   return{ok:false,error:"SafeLink engine is unavailable."};
  const r=globalThis.VIRIFIXOSafeLink.analyzeUrl(input);
  if(!r.ok)return r;
  return{ok:true,kind:"pre_click",verdict:r.verdict,hostname:r.hostname,normalizedUrl:r.normalizedUrl,
   signals:r.flags,redirectStatus:r.redirectStatus,reputationStatus:r.reputationStatus,
   checks:[{name:"URL structure",status:"performed"},{name:"Redirect destination",status:"not_performed"},{name:"External reputation",status:"not_connected"},{name:"Malware scan",status:"not_performed"}],
   message:r.message,limitations:r.limitations};
 }
 const EXTENSION_TYPES={jpg:"jpeg",jpeg:"jpeg",png:"png",gif:"gif",webp:"webp",pdf:"pdf",zip:"zip",mp4:"mp4",m4v:"mp4",mov:"quicktime",webm:"ebml",mkv:"ebml",heic:"heif",heif:"heif",avif:"avif",m4a:"mp4",wav:"wav",mp3:"mp3",ogg:"ogg",flac:"flac",bmp:"bmp",tif:"tiff",tiff:"tiff"};
 const MIME_TYPES={"image/jpeg":"jpeg","image/png":"png","image/gif":"gif","image/webp":"webp","application/pdf":"pdf","application/zip":"zip","application/x-zip-compressed":"zip","video/mp4":"mp4","video/quicktime":"quicktime","video/webm":"ebml","video/x-matroska":"ebml","image/heic":"heif","image/heif":"heif","image/avif":"avif","audio/mp4":"mp4","audio/wav":"wav","audio/x-wav":"wav","audio/mpeg":"mp3","audio/ogg":"ogg","audio/flac":"flac","image/bmp":"bmp","image/tiff":"tiff"};
 async function inspectFileSignature(file){
  if(!file||typeof file.arrayBuffer!=="function")return{status:"unavailable",detectedType:"unknown",mismatch:false};
  let header;
  if(typeof file.slice==="function"){
   const part=file.slice(0,64);
   if(part&&typeof part.arrayBuffer==="function")header=new Uint8Array(await part.arrayBuffer());
  }
  if(!header){\n   const all=await file.arrayBuffer();\n   if(all instanceof ArrayBuffer)header=new Uint8Array(all.slice(0,64));\n   else if(ArrayBuffer.isView(all))header=new Uint8Array(all.buffer.slice(all.byteOffset,all.byteOffset+Math.min(all.byteLength,64)));\n   else return{status:"unavailable",detectedType:"unknown",mismatch:false};\n  }
  const ascii=(start,length)=>Array.from(header.slice(start,start+length),x=>String.fromCharCode(x)).join("");
  let detectedType="unknown";
  if(header.length>=3&&header[0]===0xff&&header[1]===0xd8&&header[2]===0xff)detectedType="jpeg";
  else if(header.length>=8&&[137,80,78,71,13,10,26,10].every((v,i)=>header[i]===v))detectedType="png";
  else if(header.length>=6&&(ascii(0,6)==="GIF87a"||ascii(0,6)==="GIF89a"))detectedType="gif";
  else if(header.length>=12&&ascii(0,4)==="RIFF"&&ascii(8,4)==="WEBP")detectedType="webp";
  else if(header.length>=5&&ascii(0,5)==="%PDF-")detectedType="pdf";
  else if(header.length>=4&&header[0]===0x50&&header[1]===0x4b&&[[3,4],[5,6],[7,8]].some(pair=>header[2]===pair[0]&&header[3]===pair[1]))detectedType="zip";
  else if(header.length>=12&&ascii(0,4)==="RIFF"&&ascii(8,4)==="WAVE")detectedType="wav";
  else if(header.length>=4&&ascii(0,4)==="OggS")detectedType="ogg";
  else if(header.length>=4&&ascii(0,4)==="fLaC")detectedType="flac";
  else if(header.length>=3&&ascii(0,3)==="ID3")detectedType="mp3";
  else if(header.length>=2&&header[0]===0xff&&(header[1]&0xe0)===0xe0)detectedType="mp3";
  else if(header.length>=4&&header[0]===0x1a&&header[1]===0x45&&header[2]===0xdf&&header[3]===0xa3)detectedType="ebml";
  else if(header.length>=2&&ascii(0,2)==="BM")detectedType="bmp";
  else if(header.length>=4&&((ascii(0,2)==="II"&&header[2]===0x2a&&header[3]===0)||(ascii(0,2)==="MM"&&header[2]===0&&header[3]===0x2a)))detectedType="tiff";
  else if(header.length>=12&&ascii(4,4)==="ftyp"){const brand=ascii(8,4);detectedType=brand==="qt  "?"quicktime":(["heic","heix","mif1","msf1"].includes(brand)?"heif":(["avif","avis"].includes(brand)?"avif":"mp4"));}
  const extension=String(file.name||"").toLowerCase().split(".").pop();
  const extensionType=EXTENSION_TYPES[extension]||null;
  const declaredMime=String(file.type||"").toLowerCase().split(";")[0].trim();
  const mimeType=MIME_TYPES[declaredMime]||null;
  const mismatch=detectedType!=="unknown"&&Boolean((extensionType&&extensionType!==detectedType)||(mimeType&&mimeType!==detectedType));
  return{status:detectedType==="unknown"?"unrecognized":mismatch?"mismatch":"recognized",detectedType,extensionType,mimeType,mismatch,
   message:detectedType==="unknown"?"No supported file signature was recognized.":mismatch?"The file signature does not match its filename extension or declared MIME type.":"A supported file signature was recognized; this is not a full structural or malware scan."};
 }
 async function fingerprintFile(file){
  if(!file||typeof file.arrayBuffer!=="function")return{ok:false,error:"Choose a readable file."};
  if(!Number.isFinite(file.size)||file.size<0)return{ok:false,error:"File size is unavailable."};
  if(file.size>MAX_FILE_BYTES)return{ok:false,error:"File exceeds the 100 MB prototype limit."};
  if(!globalThis.crypto?.subtle)return{ok:false,error:"Secure SHA-256 is unavailable in this environment."};
  const signature=await inspectFileSignature(file);
  const bytes=await file.arrayBuffer();
  if(bytes.byteLength>MAX_FILE_BYTES)return{ok:false,error:"File exceeds the 100 MB prototype limit."};
  const digest=await globalThis.crypto.subtle.digest("SHA-256",bytes);
  const sha256=Array.from(new Uint8Array(digest),b=>b.toString(16).padStart(2,"0")).join("");
  return{ok:true,kind:"pre_upload",name:String(file.name||"unnamed file").slice(0,255),
   sizeBytes:file.size,mimeType:String(file.type||"unknown").slice(0,120),sha256,signature,
   checks:[{name:"SHA-256 fingerprint",status:"performed"},{name:"File signature",status:signature.status},{name:"Metadata review",status:"basic_properties_only"},{name:"Full file structure validation",status:"not_performed"},{name:"Malware scan",status:"not_performed"}],
   verdict:"NOT_SECURITY_SCANNED",
   message:"A local fingerprint and basic file-signature review were created. This file has NOT been scanned for malware and is not certified safe.",
   limitations:["The original file was not uploaded or executed.","A file signature check reads only a short header; it is not full format validation.","A hash identifies exact bytes; it does not prove authenticity or safety.","No antivirus or malware-scanning engine is connected."]};
 }
 return{reviewUrl,fingerprintFile,inspectFileSignature,MAX_FILE_BYTES};
});
