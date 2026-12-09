"use strict";

const net = require("node:net");

const SHORTENERS = new Set([
  "bit.ly", "t.co", "tinyurl.com", "is.gd", "ow.ly", "buff.ly",
  "rebrand.ly", "cutt.ly", "shorturl.at", "rb.gy", "lnkd.in"
]);
const SUSPICIOUS_TLDS = new Set(["zip", "mov", "country", "gq", "tk", "ml", "cf"]);

function isPrivateIpv4(ip) {
  const p = ip.split(".").map(Number);
  return p[0] === 0 || p[0] === 10 || p[0] === 127 ||
    (p[0] === 169 && p[1] === 254) ||
    (p[0] === 172 && p[1] >= 16 && p[1] <= 31) ||
    (p[0] === 192 && p[1] === 168) ||
    (p[0] === 100 && p[1] >= 64 && p[1] <= 127) ||
    p[0] >= 224;
}

function isPrivateIpv6(ip) {
  const x = ip.toLowerCase().split("%")[0];
  return x === "::" || x === "::1" || x.startsWith("fc") ||
    x.startsWith("fd") || /^fe[89ab]/.test(x) || x.startsWith("::ffff:");
}

function analyzeUrl(input) {
  if (typeof input !== "string" || !input.trim()) {
    return { ok: false, error: "أدخل رابطاً نصياً للفحص." };
  }
  const raw = input.trim();
  if (raw.length > 2048) return { ok: false, error: "الرابط أطول من الحد المسموح (2048 حرفاً)." };

  let url;
  try {
    url = new URL(raw);
  } catch {
    return { ok: false, error: "صيغة الرابط غير صالحة. أدخل الرابط كاملاً مع https:// أو http://." };
  }
  if (!["http:", "https:"].includes(url.protocol)) {
    return { ok: false, error: "يسمح فقط بروابط HTTP وHTTPS؛ لن يتم فتح الرابط." };
  }
  if (url.username || url.password) {
    return { ok: false, error: "الرابط يحتوي بيانات دخول مضمنة وقد يخفي وجهته الحقيقية." };
  }

  const host = url.hostname.toLowerCase().replace(/^\[|\]$/g, "").replace(/\.$/, "");
  const ipType = net.isIP(host);
  const localName = host === "localhost" || host.endsWith(".localhost") ||
    host.endsWith(".local") || host.endsWith(".internal") || host === "metadata.google.internal";
  const privateIp = ipType === 4 ? isPrivateIpv4(host) : ipType === 6 ? isPrivateIpv6(host) : false;
  if (localName || privateIp) {
    return { ok: false, blocked: true, error: "تم رفض عنوان محلي أو خاص. لا يفحص SafeLink الشبكات الداخلية أو عناوين الأجهزة." };
  }

  const flags = [];
  let score = 0;
  const add = (code, severity, points, detail) => {
    flags.push({ code, severity, detail });
    score += points;
  };

  if (ipType) add("IP_ADDRESS_HOST", "medium", 25, "يستخدم الرابط عنوان IP بدلاً من اسم نطاق.");
  if (host.startsWith("xn--") || host.split(".").some(x => x.startsWith("xn--"))) {
    add("PUNYCODE_HOST", "medium", 20, "اسم النطاق يحتوي تمثيلاً دولياً قد يُستخدم لمحاكاة أسماء أخرى.");
  }
  if (SHORTENERS.has(host)) add("SHORTENED_URL", "medium", 20, "الرابط يستخدم خدمة اختصار؛ الوجهة النهائية غير معروفة لأن التحويل لم يُتبع.");
  if (url.protocol === "http:") add("UNENCRYPTED_HTTP", "low", 8, "الرابط لا يستخدم HTTPS.");
  if (url.port && !["80", "443"].includes(url.port)) add("UNCOMMON_PORT", "low", 10, "الرابط يستخدم منفذاً غير شائع.");
  if (host.split(".").length >= 5) add("MANY_SUBDOMAINS", "low", 8, "اسم النطاق يحتوي عدداً كبيراً من النطاقات الفرعية.");
  if (host.includes("xn--") || /[^\x00-\x7F]/.test(host)) {
    if (!flags.some(f => f.code === "PUNYCODE_HOST")) add("NON_ASCII_HOST", "low", 8, "اسم النطاق يحتوي أحرفاً غير لاتينية.");
  }
  if (SUSPICIOUS_TLDS.has(host.split(".").pop())) add("UNCOMMON_TLD", "low", 8, "امتداد النطاق ضمن قائمة امتدادات تتطلب تدقيقاً إضافياً.");
  const authority = raw.match(/^[a-zA-Z][a-zA-Z\\d+.-]*:\\/\\/([^/?#]*)/)?.[1] || "";\n  if (authority.includes("@")) add("AT_SYMBOL_IN_URL", "low", 8, "يحتوي جزء اسم المضيف على الرمز @؛ تحقق من اسم المضيف المعروض.");
  const pathAndQuery = (url.pathname + " " + url.search).toLowerCase();
  const videoLure = /(?:video|watch|clip|stream|media|confidential)/i.test(pathAndQuery);
  const updateLure = /(?:flash|player|codec|plugin|update|installer|install|download)/i.test(pathAndQuery);
  if (videoLure && updateLure) {
    add("VIDEO_PLAYER_UPDATE_LURE", "high", 35, "يجمع الرابط بين محتوى فيديو ومؤشرات تنزيل أو تحديث مشغل/إضافة؛ قد يكون طُعماً لتثبيت برنامج.");
  }

  let decodedPath = url.pathname;
  try { decodedPath = decodeURIComponent(url.pathname); } catch { /* malformed escapes remain subject to raw-path checks */ }
  const executablePath = /\.(?:exe|msi|scr|bat|cmd|com|dll|apk|dmg|pkg)(?:$|[?#]|\s)/i.test(decodedPath + " " + url.search) || /\.(?:exe|msi|scr|bat|cmd|com|dll|apk|dmg|pkg)(?:$|[?#]|\s)/i.test(pathAndQuery);
  if (executablePath) {
    add("EXECUTABLE_DOWNLOAD_PATH", "high", 35, "يشير مسار الرابط إلى ملف تنفيذي أو حزمة تطبيق؛ لا تقم بتنزيله أو تشغيله من مصدر غير موثوق.");
  }

  const trustedBrandDomains = {
    adobe: ["adobe.com"],
    microsoft: ["microsoft.com"],
    apple: ["apple.com"],
    google: ["google.com"],
    youtube: ["youtube.com"],
    whatsapp: ["whatsapp.com"],
    facebook: ["facebook.com"]
  };
  for (const [brand, domains] of Object.entries(trustedBrandDomains)) {
    const containsBrand = host.split(".").some(label => label.includes(brand));
    const isOfficialDomain = domains.some(domain => host === domain || host.endsWith("." + domain));
    if (containsBrand && !isOfficialDomain) {
      add("POSSIBLE_BRAND_IMPERSONATION", "high", 35, "يحتوي اسم النطاق على اسم علامة معروفة دون أن يكون ضمن نطاقها الرسمي؛ تحقق من النطاق بعناية.");
      break;
    }
  }

  if (url.href.length > 500) add("LONG_URL", "low", 5, "الرابط طويل بشكل ملحوظ.");

  score = Math.min(score, 100);
  const verdict = score >= 40 ? "HIGH_RISK" : score >= 15 ? "CAUTION" : "NO_KNOWN_INDICATORS";
  return {
    ok: true,
    product: "VIRIFIXO SafeLink",
    version: "0.1.0",
    verdict,
    score,
    normalizedUrl: url.href,
    hostname: host,
    protocol: url.protocol,
    flags,
    redirectStatus: "NOT_CHECKED",
    reputationStatus: "NOT_CONNECTED",
    message: verdict === "NO_KNOWN_INDICATORS"
      ? "لم تظهر مؤشرات مبدئية ضمن الفحوص المحلية المحدودة؛ هذا لا يثبت أن الرابط آمن."
      : "ظهرت مؤشرات تستدعي الحذر. لا تفتح الرابط قبل التحقق من مصدره ووجهته.",
    limitations: [
      "لم يتم فتح الرابط أو جلب محتواه أو اتباع التحويلات.",
      "لم يتم إجراء فحص سمعة خارجي في هذه النسخة.",
      "النتيجة تحليل أولي وليست حكماً قاطعاً على سلامة الرابط أو ضرره."
    ]
  };
}

module.exports = { analyzeUrl };
