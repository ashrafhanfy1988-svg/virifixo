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

 const FACEBOOK_HOSTS=new Set(["facebook.com","m.facebook.com","web.facebook.com","fb.com","fb.watch"]);
 const WHATSAPP_HOSTS=new Set(["whatsapp.com","www.whatsapp.com","wa.me","api.whatsapp.com","chat.whatsapp.com"]);
 const FACEBOOK_RESERVED=new Set(["watch","reel","reels","story.php","photo.php","permalink.php","share","sharer","events","groups","marketplace","pages","gaming","login","checkpoint","recover","profile.php","friends","settings","help","policies","about","business","ads","messages","notifications","search","hashtag","plugins","dialog"]);
 function inspectPublisherUrl(input){
  let parsed;
  const raw=String(input||"").trim();
  try{parsed=new URL(raw);}catch{
   const extracted=extractSharedUrl(raw);
   if(!extracted)return null;
   try{parsed=new URL(extracted);}catch{return null;}
  }
  if(parsed.protocol!=="https:"||parsed.username||parsed.password)return null;
  const rawHost=parsed.hostname.toLowerCase();
  const host=rawHost.startsWith("www.")?rawHost.slice(4):rawHost;
  if(FACEBOOK_HOSTS.has(host)){
   const segments=parsed.pathname.split("/").filter(Boolean).map(part=>{try{return decodeURIComponent(part);}catch{return part;}});
   let identifier=null,kind="none";
   if(host!=="fb.watch"&&segments[0]==="pages"&&segments[1]&&segments[2]){
    identifier=segments[1];kind="page-path-name";
   }else if(host!=="fb.watch"&&segments[0]==="people"&&segments[1]){
    identifier=segments[1];kind="people-path-name";
   }else if(host!=="fb.watch"&&segments[0]&&!FACEBOOK_RESERVED.has(segments[0].toLowerCase())&&/^[A-Za-z0-9._-]{2,100}$/.test(segments[0])&&segments.length>=1){
    identifier=segments[0];kind="account-path-identifier";
   }
   return {platform:"Facebook",identifier:identifier||null,identifierType:identifier?kind:"none",status:"UNVERIFIED",evidence:"Provided public URL path only",meaning:identifier?"This text is an identifier in the supplied Facebook URL, not a verified display name, account owner, or proof that the account uploaded the media.":"The supplied Facebook URL does not expose a usable account name in its path.",privacy:"No face matching, private phone lookup, sender identification, or location tracking was performed."};
  }
  if(WHATSAPP_HOSTS.has(host)){
   const segments=parsed.pathname.split("/").filter(Boolean);
   const isChannel=segments[0]==="channel"&&!!segments[1];
   return {platform:"WhatsApp",identifier:isChannel?segments[1]:null,identifierType:isChannel?"public-channel-path-id":"none",status:"UNVERIFIED",evidence:"Provided public URL path only",meaning:isChannel?"This is a channel identifier in the supplied WhatsApp URL; it does not verify the channel display name or original author.":"WhatsApp share links do not reveal the person who forwarded a message. Click-to-chat phone numbers and group invitation tokens are deliberately not extracted or displayed.",privacy:"No sender identity, private phone number, group membership, or location was accessed."};
  }
  return null;
 }
 return {extractSharedUrl,classifySharedUrl ,inspectPublisherUrl};
});
