"use strict";

(function attachQrShield(root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  if (root) root.VIRIFIXOQrShield = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function createQrShield() {
  const BRAND_DOMAINS = {
    google: ["google.com", "google.co.uk", "google.de"],
    youtube: ["youtube.com", "youtu.be"],
    apple: ["apple.com"],
    microsoft: ["microsoft.com", "live.com", "outlook.com"],
    paypal: ["paypal.com"],
    amazon: ["amazon.com", "amazon.co.uk", "amazon.de"],
    facebook: ["facebook.com", "fb.com"],
    instagram: ["instagram.com"],
    whatsapp: ["whatsapp.com", "whatsapp.net"],
    tiktok: ["tiktok.com"],
    netflix: ["netflix.com"],
    linkedin: ["linkedin.com"],
    github: ["github.com"],
    x: ["x.com"]
  };

  function normalizeHost(host) {
    return String(host || "").toLowerCase()
      .replace(/[\u3002\uFF0E\uFF61]/g, ".")
      .replace(/\.$/, "");
  }

  function isPrivateIpv4(address) {
    const parts = address.split(".").map(Number);
    if (parts.length !== 4 || parts.some(n => !Number.isInteger(n) || n < 0 || n > 255)) return false;
    const [a,b,c] = parts;
    return a === 0 || a === 10 || a === 127 || a >= 224 ||
      (a === 169 && b === 254) ||
      (a === 172 && b >= 16 && b <= 31) ||
      (a === 192 && (b === 168 || (b === 0 && (c === 0 || c === 2)) || (b === 88 && c === 99))) ||
      (a === 100 && b >= 64 && b <= 127) ||
      (a === 198 && (b === 18 || b === 19 || (b === 51 && c === 100))) ||
      (a === 203 && b === 0 && c === 113);
  }

  function isPrivateHost(host) {
    const value = normalizeHost(host).replace(/^\\[|\\]$/g, "");
    if (value === "localhost" || value.endsWith(".localhost") ||
        value.endsWith(".local") || value.endsWith(".internal") ||
        value === "metadata.google.internal") return true;

    // URL parsing canonicalizes non-standard IPv4 forms before hostname is read.
    if (/^\\d{1,3}(?:\\.\\d{1,3}){3}$/.test(value) && isPrivateIpv4(value)) return true;

    // IPv4-mapped IPv6 may contain dotted decimal or two hexadecimal words.
    if (value.startsWith("::ffff:")) {
      const embedded = value.slice("::ffff:".length);
      if (/^\\d{1,3}(?:\\.\\d{1,3}){3}$/.test(embedded)) return isPrivateIpv4(embedded);
      const words = embedded.split(":");
      if (words.length === 2 && words.every(part => /^[0-9a-f]{1,4}$/i.test(part))) {
        const high = Number.parseInt(words[0], 16);
        const low = Number.parseInt(words[1], 16);
        return isPrivateIpv4([high >> 8, high & 255, low >> 8, low & 255].join("."));
      }
    }

    // IPv6 loopback/unspecified, unique-local, link-local, documentation,
    // and benchmarking prefixes are not public destinations.
    if (value === "::" || value === "::1" ||
        /^f[cd]/i.test(value) || /^fe[89ab]/i.test(value) ||
        /^2001:db8:/i.test(value) || /^2001:2:/i.test(value)) return true;
    return false;
  }

  function editDistanceAtMostOne(a, b) {
    if (Math.abs(a.length - b.length) > 1) return false;
    let i = 0, j = 0, edits = 0;
    while (i < a.length && j < b.length) {
      if (a[i] === b[j]) { i++; j++; continue; }
      if (++edits > 1) return false;
      if (a.length > b.length) i++;
      else if (b.length > a.length) j++;
      else { i++; j++; }
    }
    if (i < a.length || j < b.length) edits++;
    return edits <= 1;
  }

  function brandIndicators(host) {
    const labels = host.split(".");
    const findings = [];
    for (const [brand, domains] of Object.entries(BRAND_DOMAINS)) {
      const official = domains.some(domain => host === domain || host.endsWith("." + domain));
      if (official) continue;
      const containsBrand = brand.length >= 4 && labels.some(label =>
        label === brand || label.startsWith(brand + "-") || label.endsWith("-" + brand) ||
        label.includes("-" + brand + "-") || label.startsWith(brand + "_") ||
        label.endsWith("_" + brand) || label.includes("_" + brand + "_"));
      const closeLookalike = labels.some(label => {
        const ascii = label.replace(/^xn--/, "").replace(/[0]/g, "o").replace(/[1|!]/g, "l").replace(/[3]/g, "e").replace(/[5]/g, "s").replace(/[7]/g, "t");
        return ascii.length >= 4 && editDistanceAtMostOne(ascii, brand);
      });
      if (containsBrand || closeLookalike) {
        findings.push("The domain contains a brand name or a close look-alike without being an identified official domain (" + brand + "). Verify the exact registered domain independently. | يحتوي النطاق اسماً تجارياً أو اسماً قريباً منه دون أن يكون نطاقاً رسمياً معروفاً؛ تحقق من النطاق المسجل بشكل مستقل.");
      }
    }
    return findings;
  }

  function inspectRedirectParameters(url) {
    const findings = [];
    const keys = new Set(["url", "u", "target", "dest", "destination", "redirect", "redirect_url", "redirect_uri", "return", "return_url", "next", "continue", "to"]);
    const visited = new Set();
    let foundExternal = false;
    let foundPrivateDestination = false;
    function inspect(current, depth) {
      if (depth > 4 || visited.has(current.href)) return;
      visited.add(current.href);
      for (const [key, rawValue] of current.searchParams.entries()) {
        if (!keys.has(key.toLowerCase()) || !rawValue || rawValue.length > 2048) continue;
        let candidate = rawValue;
        for (let pass = 0; pass < 3; pass++) {
          try {
            const decoded = decodeURIComponent(candidate.replace(/\+/g, "%20"));
            if (decoded === candidate) break;
            candidate = decoded;
          } catch (_) { break; }
        }
        if (!/^https?:\/\//i.test(candidate)) continue;
        try {
          const nested = new URL(candidate);
          if (nested.origin !== current.origin) foundExternal = true;
          if (isPrivateHost(nested.hostname)) foundPrivateDestination = true;
          if (depth < 4) inspect(nested, depth + 1);
        } catch (_) {
          findings.push("A redirect-style parameter contains a destination that could not be safely interpreted. | يحتوي الرابط معامل تحويل يتضمن وجهة تعذر تفسيرها بأمان.");
        }
      }
    }
    inspect(url, 0);
    if (foundExternal) {
      findings.push("A redirect-style parameter points to a different website, possibly through nested or encoded destinations. The final destination may change after opening; review it carefully. | يحتوي الرابط معامل تحويل يشير إلى موقع مختلف، وربما عبر وجهات متداخلة أو مشفرة؛ تحقق من الوجهة النهائية.");
    }
    if (foundPrivateDestination) {
      findings.push("A nested redirect destination points to a local, private, or device-metadata host. Do not open it; the destination was identified from the URL text only and was not contacted. | تشير وجهة تحويل متداخلة إلى مضيف محلي أو خاص أو خاص ببيانات الجهاز؛ لا تفتحها. تم تحديد ذلك من نص الرابط فقط دون الاتصال بالوجهة.");
    }
    return findings;
  }
  function inspectPhishingLanguage(url, host) {
    const terms = /(?:^|[./_-])(login|log-in|signin|sign-in|verify|verification|secure|account|password|billing|wallet|payment|support|recover|update|confirm)(?:$|[./_?&=-])/i;
    if (!terms.test(host + url.pathname + url.search)) return [];
    return ["The URL contains sign-in, account, payment, or verification language often used in phishing lures. This is a warning signal, not proof of fraud. | يحتوي الرابط كلمات مرتبطة بتسجيل الدخول أو الحسابات أو الدفع أو التحقق؛ هذا مؤشر تحذيري وليس دليلاً قاطعاً على الاحتيال."];
  }
  function inspectInstitutionImpersonation(host) {
    const findings = [];
    const labels = host.split(".");
    const bankTerms = /\b(?:bank|banking|alrajhi|rajhi|snb|alahli|ahli|riyadbank|riyad|alinma|anb|sabb|bilad|meem|urpay|stcpay)\b/i;
    const bankBrands = ["alrajhi", "alahli", "riyadbank", "alinma", "albilad", "urpay", "stcpay"];
    const bankBrandLookalike = labels.some(label => {
      const normalized = label.toLowerCase().replace(/[0]/g, "o").replace(/[1|!]/g, "i").replace(/[3]/g, "e").replace(/[5]/g, "s").replace(/[7]/g, "t");
      return bankBrands.some(brand => normalized.includes(brand) ||
        (normalized.length >= brand.length - 1 && normalized.length <= brand.length + 1 &&
          editDistanceAtMostOne(normalized, brand)));
    });
    const governmentTerms = /\b(?:gov|government|ministry|moi|absher|nafath|tawakkalna|municipality|customs|zakat)\b/i;
    const officialGovernmentSuffix = /(?:^|\.)(?:gov\.(?:sa|uk|au|in|ca|nz|sg|ae|qa|bh|kw|om|jo|eg)|gov)$/i.test(host);
    if (bankTerms.test(host) || bankBrandLookalike) {
      findings.push("The domain contains a bank or financial-service name/term, or a close look-alike. This does not establish that it belongs to that institution; verify the exact domain using a trusted source. | يحتوي النطاق اسماً أو مصطلحاً مصرفياً أو اسماً قريباً منه؛ وهذا لا يثبت تبعيته للمؤسسة، فتحقق من النطاق عبر مصدر موثوق.");
    }
    if (governmentTerms.test(host) && !officialGovernmentSuffix) {
      findings.push("The domain uses government-related wording but does not end in a recognized government domain suffix. Treat the claimed affiliation as unverified. | يستخدم النطاق ألفاظاً مرتبطة بجهة حكومية لكنه لا ينتهي بلاحقة حكومية معروفة؛ اعتبر الانتساب غير متحقق منه.");
    }
    return findings;
  }

  function analyzePayload(input) {
    if (typeof input !== "string" || !input.trim()) {
      return { ok:false, type:"EMPTY", verdict:"INVALID", indicators:["No QR payload was provided. | لم يتم إدخال محتوى QR."] };
    }
    const payload = input.trim();
    if (payload.length > 4096) {
      return { ok:false, type:"OVERSIZED", verdict:"REJECTED", indicators:["Payload exceeds the 4096-character review limit. | المحتوى يتجاوز الحد المسموح."] };
    }

    if (/^WIFI:/i.test(payload)) {
      const hasPassword = /(?:^|;)P:/i.test(payload);
      return {
        ok:true, type:"WIFI_CONFIGURATION", verdict:"SENSITIVE",
        indicators:["This QR payload appears to contain Wi-Fi connection settings. | يبدو أن الرمز يحتوي إعدادات اتصال Wi-Fi.",
          ...(hasPassword ? ["It appears to include a Wi-Fi password. The password is intentionally not displayed or transmitted. | يبدو أنه يتضمن كلمة مرور Wi-Fi؛ لن نعرضها أو نرسلها."] : [])],
        sensitive:true, host:null
      };
    }

    if (/^(?:BEGIN:VCARD|MECARD:)/i.test(payload)) {
      return {ok:true,type:"CONTACT_CARD",verdict:"REVIEW",indicators:["The QR payload contains contact information. Verify the person and details before saving. | يحتوي الرمز بيانات اتصال؛ تحقق من هوية صاحبها قبل الحفظ."],sensitive:true};
    }

    if (/^(?:mailto:|tel:|sms:|smsto:|geo:)/i.test(payload)) {
      const scheme = payload.slice(0,payload.indexOf(":")).toLowerCase();
      return {ok:true,type:scheme.toUpperCase()+"_ACTION",verdict:"CAUTION",indicators:["The QR code may initiate a communication or location action. Review the recipient and content before proceeding. | قد يبدأ الرمز اتصالاً أو رسالة أو إجراءً متعلقاً بالموقع؛ راجع التفاصيل قبل المتابعة."]};
    }

    let url;
    try { url = new URL(payload); }
    catch {
      return {ok:true,type:"UNKNOWN_TEXT",verdict:"REVIEW",indicators:["The payload is not a recognized web URL or supported QR data format. Do not open or execute it automatically. | المحتوى ليس رابط ويب معروفاً أو صيغة QR مدعومة؛ لا تفتحه أو تنفذه تلقائياً."]};
    }

    const scheme = url.protocol.toLowerCase();
    if (scheme !== "https:" && scheme !== "http:") {
      return {ok:true,type:"NON_WEB_SCHEME",verdict:"BLOCK",indicators:["This QR payload uses a non-web or executable URI scheme ("+scheme+"). Do not launch it automatically. | يستخدم الرمز مخطط URI غير مخصص للويب أو قابلاً لتنفيذ إجراء؛ لا تشغله تلقائياً."]};
    }
    if (url.username || url.password) {
      return {ok:true,type:"WEB_URL",verdict:"HIGH_RISK",host:url.hostname,indicators:["The URL embeds credentials before the host name. This can disguise the actual destination. | يحتوي الرابط بيانات اعتماد مضمّنة قد تخفي الوجهة الحقيقية."]};
    }
    const host = normalizeHost(url.hostname);
    if (!host || isPrivateHost(host)) {
      return {ok:true,type:"WEB_URL",verdict:"BLOCK",host,indicators:["The URL points to a local or private host. Do not open it unless you understand the intended local network action. | يشير الرابط إلى مضيف محلي أو خاص؛ لا تفتحه إلا إذا كنت تفهم الإجراء المقصود على الشبكة المحلية."]};
    }

    const indicators = [];
    let verdict = "REVIEW";
    if (/^\d{1,3}(?:\.\d{1,3}){3}$/.test(host) || host.includes(":")) {
      indicators.push("The QR code points directly to an IP address instead of a recognizable domain. Verify the destination before proceeding. | يشير رمز QR مباشرةً إلى عنوان IP بدلاً من نطاق معروف؛ تحقق من الوجهة قبل المتابعة.");
      verdict = "CAUTION";
    }
    if (host.split(".").some(part => part.startsWith("xn--"))) {
      indicators.push("The host uses internationalized/punycode labels; this can conceal visually similar characters. Check the spelling carefully. | يحتوي اسم المضيف ترميز Punycode؛ وقد يخفي أحرفاً متشابهة بصرياً. تحقق من التهجئة بدقة.");
      verdict = "CAUTION";
    }
    const brandFlags = brandIndicators(host);
    if (brandFlags.length) {
      indicators.push(...brandFlags);
      verdict = "HIGH_RISK";
    }
    const redirectFlags = inspectRedirectParameters(url);
    if (redirectFlags.length) {
      indicators.push(...redirectFlags);
      if (verdict !== "HIGH_RISK") verdict = "HIGH_RISK";
    }
    const phishingFlags = inspectPhishingLanguage(url, host);
    if (phishingFlags.length) {
      indicators.push(...phishingFlags);
      if (verdict === "REVIEW") verdict = "CAUTION";
    }
    const institutionFlags = inspectInstitutionImpersonation(host);
    if (institutionFlags.length) {
      indicators.push(...institutionFlags);
      if (verdict === "REVIEW") verdict = "CAUTION";
    }
    if (/^http:$/i.test(scheme)) {
      indicators.push("The URL uses unencrypted HTTP. | الرابط يستخدم HTTP غير المشفر.");
      if (verdict !== "HIGH_RISK") verdict = "CAUTION";
    }
    if (/(?:^|\.)(?:bit\.ly|t\.co|tinyurl\.com|is\.gd|ow\.ly|buff\.ly|cutt\.ly)$/i.test(host)) {
      indicators.push("The URL uses a shortening service; its final destination is unknown. | يستخدم الرابط خدمة اختصار ولا نعرف وجهته النهائية.");
      if (verdict !== "HIGH_RISK") verdict = "CAUTION";
    }
    // Inspect parameter names in both the query and fragment. OAuth-style access
    // tokens are commonly returned in URL fragments and must never be echoed.
    const sensitiveKeys = new Set([
      "token", "access_token", "refresh_token", "id_token", "session",
      "sessionid", "auth", "auth_token", "code", "key", "api_key",
      "apikey", "client_secret", "password", "secret", "jwt"
    ]);
    function hasSensitiveParameter(params) {
      for (const [key, value] of params.entries()) {
        if (sensitiveKeys.has(key.toLowerCase()) && value) return true;
      }
      return false;
    }
    const fragment = url.hash.startsWith("#") ? url.hash.slice(1) : url.hash;
    const fragmentQuery = fragment.includes("?") ? fragment.slice(fragment.indexOf("?") + 1) : fragment;
    const sensitiveToken = hasSensitiveParameter(url.searchParams) ||
      hasSensitiveParameter(new URLSearchParams(fragmentQuery));
    if (sensitiveToken) {
      indicators.push("The URL appears to contain an access/session token or secret. Do not share it or submit it to external services. | يبدو أن الرابط يحتوي رمز وصول أو جلسة أو سراً؛ لا تشاركه ولا ترسله إلى خدمات خارجية.");
      // Sensitivity is an independent data-handling flag. Do not let it
      // downgrade an existing security warning such as HTTP or a shortener.
      if (verdict === "REVIEW") verdict = "SENSITIVE";
    }
    if (!indicators.length) indicators.push("A web URL was identified. Its reputation and destination content have not been checked. | تم التعرف على رابط ويب، لكن لم يتم فحص سمعته أو محتوى وجهته.");
    return {ok:true,type:"WEB_URL",verdict,host,protocol:scheme,indicators,sensitive:sensitiveToken || verdict==="SENSITIVE"};
  }

  return { analyzePayload };
});
