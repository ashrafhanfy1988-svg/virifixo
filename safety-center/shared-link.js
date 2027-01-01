"use strict";
(function attachSharedLink(root,factory){
 const api=factory();
 if(typeof module==="object"&&module.exports)module.exports=api;
 if(root)root.VIRIFIXOSharedLink=api;
})(typeof globalThis!=="undefined"?globalThis:this,function(){
 const TRAILING_PUNCTUATION=new Set([".",",","!","?",";",")","]","}","\"","'"]);
 function extractSharedUrl(sharedText){
  const normalized=String(sharedText||"").trim().replace(/[\t\r]+/g,"\n");
  const candidate=normalized.split(/\s+/).find(part=>/^https?:\/\//i.test(part));
  if(!candidate)return null;
  let url=candidate;
  while(url.length&&TRAILING_PUNCTUATION.has(url.slice(-1)))url=url.slice(0,-1);
  return url||null;
 }
 function classifySharedUrl(url){
  let parsed;
  try{parsed=new URL(url);}catch{return {kind:"safelink",url,youtubeType:null};}
  let host=parsed.hostname.toLowerCase();
  if(host.startsWith("www."))host=host.slice(4);
  const youtube=host==="youtube.com"||host.endsWith(".youtube.com")||host==="youtu.be";
  if(!youtube)return {kind:"safelink",url,youtubeType:null};
  const channel=host!=="youtu.be"&&(parsed.pathname.startsWith("/@")||parsed.pathname.startsWith("/channel/")||parsed.pathname.startsWith("/user/")||parsed.pathname.startsWith("/c/"));
  return {kind:"youtube",url,youtubeType:channel?"channel":"video"};
 }
 return {extractSharedUrl,classifySharedUrl};
});
