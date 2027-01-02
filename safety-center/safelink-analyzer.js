"use strict";
(function attach(root,factory){
 const api=factory();
 if(typeof module==="object"&&module.exports)module.exports=api;
 if(root)root.VIRIFIXOSafeLinkAnalyzer=api;
})(typeof globalThis!=="undefined"?globalThis:this,function(){
 const SHORTENERS=new Set(["bit.ly","t.co","tinyurl.com","is.gd","cutt.ly","rb.gy","rebrand.ly","shorturl.at","ow.ly","buff.ly"]);
 const TERMS=/(?:^|[./_-])(login|log-in|signin|sign-in|verify|verification|secure|account|password|billing|wallet|payment|support|recover|update|confirm)(?:$|[./_?&=-])/i;
 const REDIRECTS=new Set(["url","u","target","dest","destination","redirect","redirect_url","redirect_uri","return","return_url","next","continue","to"]);
 function privateHost(host){
  const h=String(host||"").toLowerCase().replace(/^\[|\]$/g,"").replace(/\.$/,"");
  if(["localhost","metadata.google.internal"].includes(h)||[".localhost",".local",".internal",".test",".invalid",".example",".onion",".arpa"].some(suffix=>h===suffix.slice(1)||h.endsWith(suffix)))return true;
  if(h==="::"||h==="::1"||/^f[cd]/i.test(h)||/^fe[89ab]/i.test(h)||/^ff/i.test(h)||h.startsWith("2001:db8:"))return true;
  if(h.startsWith("::ffff:")){const m=h.slice(7);if(m.includes("."))return privateHost(m);const p=m.split(":");if(p.length===2&&p.every(x=>/^[0-9a-f]{1,4}$/i.test(x))){const [a,b]=p.map(x=>parseInt(x,16));return privateHost([a>>8,a&255,b>>8,b&255].join("."));}}
  const m=h.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);if(!m)return false;
  const [a,b,c,d]=m.slice(1).map(Number);if([a,b,c,d].some(n=>n>255))return false;
  return a===0||a===10||a===127||a>=224||(a===169&&b===254)||(a===172&&b>=16&&b<=31)||(a===192&&(b===0||b===168||(b===88&&c===99)))||(a===100&&b>=64&&b<=127)||(a===198&&(b===18||b===19||(b===51&&c===100)))||(a===203&&b===0&&c===113);
 }
 function analyze(input){
  if(typeof input!=="string"||!input.trim()||input.length>2048)throw new Error("Enter a URL no longer than 2048 characters.");
  let url;try{url=new URL(input.trim());}catch{throw new Error("Invalid URL.");}
  if(!["http:","https:"].includes(url.protocol))throw new Error("Only HTTP and HTTPS URLs are supported.");
  if(url.username||url.password)throw new Error("URLs containing embedded credentials are rejected.");
  if(!url.hostname||privateHost(url.hostname))throw new Error("Local, private, or special-purpose destinations are not accepted.");
  const host=url.hostname.toLowerCase().replace(/\.$/,""),flags=[];
  const add=(code,detail,weight)=>flags.push({code,severity:"review",detail,weight});
  if(url.protocol==="http:")add("HTTP_NOT_ENCRYPTED","The URL uses HTTP rather than HTTPS.",15);
  if(host.split(".").some(x=>x.startsWith("xn--")))add("PUNYCODE_DOMAIN","The domain contains an internationalized (punycode) label; inspect its spelling carefully.",15);
  if(SHORTENERS.has(host))add("URL_SHORTENER","The URL uses a known shortening service; its destination was not expanded or contacted.",12);
  if(TERMS.test(host+url.pathname+url.search))add("SENSITIVE_LANGUAGE","The URL contains account, sign-in, payment, or verification wording often used in phishing lures.",12);
  if(/^\d{1,3}(?:\.\d{1,3}){3}$/.test(host))add("IP_LITERAL_HOST","The URL uses an IP address instead of a recognizable domain name.",15);
  if(url.port&&!((url.protocol==="http:"&&url.port==="80")||(url.protocol==="https:"&&url.port==="443")))add("UNCOMMON_PORT","The URL uses a non-default web port for its protocol.",10);
  if(host.split(".").length>=5)add("MANY_SUBDOMAINS","The domain has an unusually large number of subdomain labels.",8);
  let nestedExternal=false,nestedPrivate=false;
  const visited=new Set();
  function inspectRedirect(current,depth){
   if(depth>3||visited.has(current.href))return;
   visited.add(current.href);
   for(const [key,raw] of current.searchParams.entries()){
    if(!REDIRECTS.has(key.toLowerCase())||!raw||raw.length>2048)continue;
    let candidate=raw;
    for(let pass=0;pass<3;pass++){
     try{const decoded=decodeURIComponent(candidate.replace(/\+/g,"%20"));if(decoded===candidate)break;candidate=decoded;}catch{break;}
    }
    if(!/^https?:\/\//i.test(candidate))continue;
    try{
     const nested=new URL(candidate);
     if(nested.origin!==current.origin)nestedExternal=true;
     if(privateHost(nested.hostname))nestedPrivate=true;
     if(depth<3)inspectRedirect(nested,depth+1);
    }catch{}
   }
  }
  inspectRedirect(url,0);
  if(nestedExternal)add("EXTERNAL_REDIRECT_PARAMETER","A redirect-style parameter contains a different web destination; nested destinations were inspected as URL text only and no redirect was followed.",15);
  if(nestedPrivate)add("PRIVATE_REDIRECT_DESTINATION","A nested redirect parameter points to a local, private, or special-purpose host. Do not open this URL.",25);
  const score=Math.min(100,flags.reduce((sum,f)=>sum+f.weight,0)),verdict=score>=40?"HIGH_RISK":flags.length?"REVIEW":"NO_OBVIOUS_FLAGS";
  return {ok:true,verdict,score,hostname:host,flags:flags.map(({weight,...f})=>f),message:verdict==="NO_OBVIOUS_FLAGS"?"No obvious indicators were found by this limited URL-text check.":"One or more URL indicators need review. This is not a determination that the site is malicious.",limitations:["Analysis was performed locally on this device; the URL was not sent to a server.","No DNS, reputation, malware, certificate, page-content, or antivirus check was performed.","Redirects were not followed and shortened URLs were not expanded.","A low indicator score does not prove a link is safe; a high score does not prove fraud."]};
 }
 return {analyze,isPrivateHost:privateHost};
});
