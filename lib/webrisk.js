"use strict";

const { isIP } = require("node:net");

const PROVIDER = "Google Web Risk Lookup API";
const THREAT_TYPES = ["MALWARE", "SOCIAL_ENGINEERING", "UNWANTED_SOFTWARE"];
const MAX_URL_LENGTH = 2048;
const BLOCKED_SUFFIXES = [".localhost", ".local", ".internal", ".test", ".invalid", ".example", ".onion", ".arpa"];

function createLookupRateLimiter(options = {}) {
  const maxPerMinute = options.maxPerMinute || 20;
  const maxPerDay = options.maxPerDay || 100;
  const now = options.now || Date.now;
  const minuteWindow = [];
  const dayWindow = [];
  return function allowLookup() {
    const current = now();
    while (minuteWindow.length && minuteWindow[0] <= current - 60_000) minuteWindow.shift();
    while (dayWindow.length && dayWindow[0] <= current - 86_400_000) dayWindow.shift();
    if (minuteWindow.length >= maxPerMinute || dayWindow.length >= maxPerDay) return false;
    minuteWindow.push(current);
    dayWindow.push(current);
    return true;
  };
}

function normalizeWebRiskUrl(raw) {
  if (typeof raw !== "string" || raw.length === 0 || raw.length > MAX_URL_LENGTH) {
    const error = new Error("أدخل رابطاً صالحاً بطول لا يتجاوز 2048 حرفاً.");
    error.code = "invalid_url";
    throw error;
  }

  let parsed;
  try {
    parsed = new URL(raw);
  } catch {
    const error = new Error("تعذر تحليل الرابط. أدخل رابط HTTP أو HTTPS كاملاً.");
    error.code = "invalid_url";
    throw error;
  }

  if (!["http:", "https:"].includes(parsed.protocol)) {
    const error = new Error("يسمح فقط بروابط HTTP أو HTTPS.");
    error.code = "unsupported_protocol";
    throw error;
  }
  if (parsed.username || parsed.password) {
    const error = new Error("لا ترسل روابط تحتوي على اسم مستخدم أو كلمة مرور.");
    error.code = "embedded_credentials";
    throw error;
  }
  if (parsed.port && !((parsed.protocol === "http:" && parsed.port === "80") || (parsed.protocol === "https:" && parsed.port === "443"))) {
    const error = new Error("المنافذ غير القياسية غير مدعومة في فحص السمعة.");
    error.code = "unsupported_port";
    throw error;
  }

  const hostname = parsed.hostname.toLowerCase().replace(/^\[|\]$/g, "").replace(/\.$/, "");
  parsed.hostname = hostname;
  if (!hostname || isIP(hostname) !== 0 || !hostname.includes(".")) {
    const error = new Error("لا يتم إرسال عناوين IP أو أسماء المضيفين المحلية إلى خدمة السمعة.");
    error.code = "non_public_host";
    throw error;
  }
  if (BLOCKED_SUFFIXES.some(suffix => hostname === suffix.slice(1) || hostname.endsWith(suffix))) {
    const error = new Error("أسماء المضيفين المحلية أو المحجوزة غير مدعومة.");
    error.code = "non_public_host";
    throw error;
  }
  if (hostname === "youtube.com" || hostname.endsWith(".youtube.com") || hostname === "youtu.be") {
    const error = new Error("هذا المسار مخصص للروابط الخارجية، وليس لفيديوهات YouTube.");
    error.code = "youtube_url_not_supported";
    throw error;
  }

  const queryRemoved = parsed.search.length > 0;
  const fragmentRemoved = parsed.hash.length > 0;
  parsed.search = "";
  parsed.hash = "";

  return {
    url: parsed.toString(),
    hostname,
    queryRemoved,
    fragmentRemoved
  };
}

async function lookupWebRisk(normalized, options = {}) {
  const apiKey = options.apiKey || "";
  const fetchImpl = options.fetchImpl || global.fetch;
  if (!apiKey) {
    const error = new Error("فحص السمعة عبر الإنترنت غير مهيأ؛ المتاح حالياً هو الفحص المحلي فقط.");
    error.code = "provider_not_configured";
    error.status = 503;
    throw error;
  }
  if (typeof fetchImpl !== "function") {
    const error = new Error("خدمة الاتصال غير متاحة.");
    error.code = "fetch_unavailable";
    error.status = 503;
    throw error;
  }

  const endpoint = new URL("https://webrisk.googleapis.com/v1/uris:search");
  for (const threatType of THREAT_TYPES) endpoint.searchParams.append("threatTypes", threatType);
  endpoint.searchParams.set("uri", normalized.url);

  let response;
  try {
    response = await fetchImpl(endpoint, {
      method: "GET",
      headers: { "X-Goog-Api-Key": apiKey, Accept: "application/json" },
      redirect: "error",
      signal: AbortSignal.timeout(8000)
    });
  } catch (cause) {
    const error = new Error("تعذر إكمال فحص السمعة عبر الإنترنت حالياً.");
    error.code = cause?.name === "TimeoutError" || cause?.name === "AbortError" ? "provider_timeout" : "provider_connection_error";
    error.status = error.code === "provider_timeout" ? 504 : 502;
    throw error;
  }

  const body = await response.json().catch(() => null);
  if (!response.ok) {
    const error = new Error("أعادت خدمة السمعة حالة غير ناجحة.");
    error.code = response.status === 429 ? "provider_rate_limited" : response.status === 401 || response.status === 403 ? "provider_auth_error" : "provider_upstream_error";
    error.status = response.status === 429 || response.status === 401 || response.status === 403 ? 503 : 502;
    throw error;
  }
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    const error = new Error("أعادت خدمة السمعة استجابة غير صالحة.");
    error.code = "provider_invalid_response";
    error.status = 502;
    throw error;
  }

  if (body.threat !== undefined && (!body.threat || typeof body.threat !== "object" || Array.isArray(body.threat) || !Array.isArray(body.threat.threatTypes))) {
    const error = new Error("أعادت خدمة السمعة بنية تهديد غير صالحة.");
    error.code = "provider_invalid_response";
    error.status = 502;
    throw error;
  }
  const rawThreatTypes = body.threat?.threatTypes;
  if (rawThreatTypes !== undefined && rawThreatTypes.some(value => !THREAT_TYPES.includes(value))) {
    const error = new Error("أعادت خدمة السمعة تصنيف تهديد غير معروف.");
    error.code = "provider_invalid_response";
    error.status = 502;
    throw error;
  }
  const hasThreat = Array.isArray(rawThreatTypes) && rawThreatTypes.length > 0;
  return {
    ok: true,
    status: hasThreat ? "WARNING" : "NO_INDICATOR_FOUND",
    provider: PROVIDER,
    checkedAt: new Date().toISOString(),
    checkedUrl: normalized.url,
    hostname: normalized.hostname,
    queryRemoved: normalized.queryRemoved,
    fragmentRemoved: normalized.fragmentRemoved,
    limitation: "A no-indicator result is not proof that a website, file, device, or YouTube video is safe. This lookup checks only the normalized URL sent to Google Web Risk. Raw provider threat-list details are not exposed or redistributed."
  };
}

module.exports = { PROVIDER, THREAT_TYPES, createLookupRateLimiter, normalizeWebRiskUrl, lookupWebRisk };
