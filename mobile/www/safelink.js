"use strict";
(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  if (root) root.VIRIFIXOSafeLink = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  const SHORTENERS = new Set(["bit.ly","t.co","tinyurl.com","is.gd","ow.ly","buff.ly","rebrand.ly","cutt.ly","rb.gy","lnkd.in"]);
  const SECRET_KEYS = new Set(["token","access_token","refresh_token","id_token","session","sessionid","auth","auth_token","code","key","api_key","apikey","client_secret","password","secret","jwt"]);
  const BRANDS = ["google","youtube","apple","microsoft","paypal","amazon","facebook","instagram","whatsapp","tiktok","netflix","linkedin"];
  function privateIPv4(host) {
    const a = host.split(".").map(Number);
    if (a.length !== 4 || a.some(n => !Number.isInteger(n) || n < 0 || n > 255)) return false;
    const [x,y] = a;
    return x===0 || x===10 || x===127 || x>=224 || (x===169&&y===254) ||
      (x===172&&y>=16&&y<=31) || (x===192&&y===168) || (x===100&&y>=64&&y<=127) ||
      (x===198&&(y===18||y===19||y===51)) || (x===203&&y===0) ||
      (x===192&&y===0) || (x===192&&y===88&&a[2]===99);
  }
  function privateIPv6(host) {
    if (host==="::" || host==="::1" || /^f[cd]/i.test(host) ||
        /^fe[89ab]/i.test(host) || /^fe[c-f]/i.test(host) ||
        /^ff/i.test(host) || host.startsWith("2001:db8:")) return true;
    if (!host.startsWith("::ffff:")) return false;
    const mapped=host.slice(7);
    if (mapped.includes(".")) return privateIPv4(mapped);
    const groups=mapped.split(":");
    if (groups.length<2) return false;
    const high=parseInt(groups[groups.length-2],16), low=parseInt(groups[groups.length-1],16);
    if (![high,low].every(n=>Number.isInteger(n)&&n>=0&&n<=65535)) return false;
    return privateIPv4([high>>8,high&255,low>>8,low&255].join("."));
  }
  function analyzeUrl(input) {
    if (typeof input !== "string" || !input.trim()) return {ok:false,error:"Enter a URL to review."};
    const raw=input.trim();
    if (raw.length>2048) return {ok:false,error:"URL exceeds the 2048-character limit."};
    let url;
    try { url=new URL(raw); } catch { return {ok:false,error:"Enter a complete valid URL, including https:// or http://."}; }
    if (url.protocol!=="https:" && url.protocol!=="http:") return {ok:false,error:"Only HTTP and HTTPS URLs are supported. Nothing was opened."};
    if (url.username || url.password) return {ok:false,error:"The URL embeds credentials before its host. Do not use it."};
    const host=url.hostname.toLowerCase().replace(/^\[|\]$/g,"").replace(/\.$/,"");
    const local=host==="localhost" || host.endsWith(".localhost") || host.endsWith(".local") || host.endsWith(".internal") || host==="metadata.google.internal";
    const ipv4=/^\d{1,3}(?:\.\d{1,3}){3}$/.test(host);
    const ipv6=host.includes(":");
    if (local || (ipv4&&privateIPv4(host)) || (ipv6&&privateIPv6(host)))
      return {ok:false,blocked:true,error:"Local, private, or special-purpose network destinations are blocked."};
    const flags=[];
    const add=(code,detail,severity="caution")=>flags.push({code,detail,severity});
    if (url.protocol==="http:") add("HTTP_NOT_ENCRYPTED","The destination does not use HTTPS.");
    if (ipv4||ipv6) add("IP_ADDRESS_HOST","The URL uses an IP address instead of a recognizable domain.");
    if (host.split(".").some(x=>x.startsWith("xn--"))) add("PUNYCODE_HOST","The domain contains internationalized labels; check for look-alike characters.");
    if (SHORTENERS.has(host)) add("SHORTENED_URL","This is a shortened link; its final destination was not checked.");
    if (url.port && url.port!=="80" && url.port!=="443") add("UNCOMMON_PORT","The URL uses an uncommon port.");
    if (host.split(".").length>=5) add("MANY_SUBDOMAINS","The hostname contains many subdomains.");
    if (BRANDS.some(b=>host.split(".").some(label=>label===b||label.startsWith(b+"-")||label.endsWith("-"+b)) ) &&
        !BRANDS.some(b=>host===b+".com"||host.endsWith("."+b+".com")|| (b==="youtube"&&host==="youtu.be")))
      add("POSSIBLE_BRAND_IMPERSONATION","A brand-like label appears outside a recognized matching domain.","high");
    const sensitive=[...url.searchParams.keys()].some(k=>SECRET_KEYS.has(k.toLowerCase()));
    const fragment=url.hash.slice(1);
    const fragmentParams=new URLSearchParams(fragment.includes("?")?fragment.slice(fragment.indexOf("?")+1):fragment);
    const hasSecret=sensitive||[...fragmentParams.keys()].some(k=>SECRET_KEYS.has(k.toLowerCase()));
    if(hasSecret) add("SENSITIVE_PARAMETER","The URL appears to contain a token or secret. Its value is hidden in the displayed URL.");
    const clean=new URL(url.href);
    for(const key of [...clean.searchParams.keys()]) if(SECRET_KEYS.has(key.toLowerCase())) clean.searchParams.set(key,"[REDACTED]");
    if(clean.hash) {
      const h=clean.hash.slice(1), i=h.indexOf("?");
      const params=new URLSearchParams(i>=0?h.slice(i+1):h); let changed=false;
      for(const key of [...params.keys()]) if(SECRET_KEYS.has(key.toLowerCase())) {params.set(key,"[REDACTED]");changed=true;}
      if(changed) clean.hash=i>=0?"#"+h.slice(0,i+1)+params.toString():"#"+params.toString();
    }
    const score=flags.reduce((n,f)=>n+(f.severity==="high"?35:10),0);
    return {ok:true,product:"VIRIFIXO SafeLink",verdict:score>=35?"HIGH_RISK":score>=10?"CAUTION":"NO_KNOWN_INDICATORS",
      score:Math.min(score,100),hostname:host,normalizedUrl:clean.href,flags,
      redirectStatus:"NOT_CHECKED",reputationStatus:"NOT_CONNECTED",
      message:flags.length?"Indicators require caution. Do not open a link solely because this review looks low-risk.":"No indicators were found by these limited local checks; this does not prove the URL is safe.",
      limitations:["The destination was not opened and redirects were not followed.","No malware scan or external reputation lookup was performed.","This heuristic review cannot guarantee that a link is safe."]};
  }
  return {analyzeUrl};
});
