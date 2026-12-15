"use strict";

const SHORTENER_HOSTS = new Set([
  "bit.ly", "t.co", "tinyurl.com", "is.gd", "cutt.ly", "rb.gy",
  "rebrand.ly", "shorturl.at", "ow.ly", "buff.ly"
]);
const SUSPICIOUS_TERMS = /(?:^|[./_-])(login|log-in|signin|sign-in|verify|verification|secure|account|password|billing|wallet|payment|support|recover|update|confirm)(?:$|[./_?&=-])/i;
const REDIRECT_KEYS = new Set(["url", "u", "target", "dest", "destination", "redirect", "redirect_url", "redirect_uri", "return", "return_url", "next", "continue", "to"]);

function isPrivateHost(host) {
  const h = String(host || "").toLowerCase().replace(/^\[|\]$/g, "").replace(/\.$/, "");
  if (h === "localhost" || h.endsWith(".localhost") || h.endsWith(".local") ||
      h.endsWith(".internal") || h === "metadata.google.internal") return true;
  if (h === "::" || h === "::1" || /^f[cd]/i.test(h) || /^fe[89ab]/i.test(h) ||
      /^ff/i.test(h) || h.startsWith("2001:db8:")) return true;
  if (h.startsWith("::ffff:")) {
    const mapped = h.slice("::ffff:".length);
    if (mapped.includes(".")) return isPrivateHost(mapped);
    const parts = mapped.split(":");
    if (parts.length === 2 && parts.every(part => /^[0-9a-f]{1,4}$/i.test(part))) {
      const [hi, lo] = parts.map(part => parseInt(part, 16));
      return isPrivateHost([hi >> 8, hi & 255, lo >> 8, lo & 255].join("."));
    }
  }
  const m = h.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
  if (!m) return false;
  const [a,b,c,d] = m.slice(1).map(Number);
  if ([a,b,c,d].some(n => n > 255)) return false;
  return a === 0 || a === 10 || a === 127 || a >= 224 ||
    (a === 169 && b === 254) || (a === 172 && b >= 16 && b <= 31) ||
    (a === 192 && b === 168) || (a === 100 && b >= 64 && b <= 127) ||
    (a === 192 && (b === 0 || b === 2)) ||
    (a === 198 && (b === 18 || b === 19 || (b === 51 && c === 100))) ||
    (a === 203 && b === 0 && c === 113);
}

function analyzeSafeLink(input) {
  if (typeof input !== "string" || input.length === 0 || input.length > 2048) {
    const error = new Error("URL must be a non-empty string no longer than 2048 characters.");
    error.status = 400;
    throw error;
  }
  let url;
  try { url = new URL(input); }
  catch { const error = new Error("Invalid URL."); error.status = 400; throw error; }
  if (!["http:", "https:"].includes(url.protocol)) {
    const error = new Error("Only HTTP and HTTPS URLs are supported."); error.status = 400; throw error;
  }
  if (url.username || url.password) {
    const error = new Error("URLs containing embedded credentials are rejected."); error.status = 400; throw error;
  }
  if (!url.hostname || isPrivateHost(url.hostname)) {
    const error = new Error("Local, private, or special-purpose destinations are not accepted."); error.status = 400; throw error;
  }

  const host = url.hostname.toLowerCase().replace(/\.$/, "");
  const flags = [];
  const add = (code, severity, detail) => flags.push({ code, severity, detail });
  if (url.protocol === "http:") add("HTTP_NOT_ENCRYPTED", "review", "The URL uses HTTP rather than HTTPS.");
  if (host.startsWith("xn--") || host.split(".").some(label => label.startsWith("xn--"))) {
    add("PUNYCODE_DOMAIN", "review", "The domain contains an internationalized (punycode) label; inspect its spelling carefully.");
  }
  if (SHORTENER_HOSTS.has(host)) add("URL_SHORTENER", "review", "The URL uses a known shortening service; its destination was not expanded or contacted.");
  if (SUSPICIOUS_TERMS.test(host + url.pathname + url.search)) {
    add("SENSITIVE_LANGUAGE", "review", "The URL contains account, sign-in, payment, or verification wording often used in phishing lures.");
  }
  if (/^\d{1,3}(?:\.\d{1,3}){3}$/.test(host)) {
    add("IP_LITERAL_HOST", "review", "The URL uses an IP address instead of a recognizable domain name.");
  }
  if (url.port && !["80", "443"].includes(url.port)) add("UNCOMMON_PORT", "review", "The URL uses a non-standard web port.");
  if (host.split(".").length >= 5) add("MANY_SUBDOMAINS", "review", "The domain has an unusually large number of subdomain labels.");

  let nestedExternal = false;
  for (const [key, raw] of url.searchParams.entries()) {
    if (!REDIRECT_KEYS.has(key.toLowerCase()) || raw.length > 2048) continue;
    try {
      const nested = new URL(raw);
      if (["http:", "https:"].includes(nested.protocol) && nested.origin !== url.origin) nestedExternal = true;
    } catch { /* Non-URL parameter values are ignored. */ }
  }
  if (nestedExternal) add("EXTERNAL_REDIRECT_PARAMETER", "review", "A redirect-style parameter contains a different web destination; the redirect was not followed.");

  const weights = { HTTP_NOT_ENCRYPTED: 15, PUNYCODE_DOMAIN: 15, URL_SHORTENER: 12,
    SENSITIVE_LANGUAGE: 12, IP_LITERAL_HOST: 15, UNCOMMON_PORT: 10,
    MANY_SUBDOMAINS: 8, EXTERNAL_REDIRECT_PARAMETER: 15 };
  const score = Math.min(100, flags.reduce((sum, flag) => sum + (weights[flag.code] || 0), 0));
  const verdict = score >= 40 ? "HIGH_RISK" : score >= 15 ? "REVIEW" : "NO_OBVIOUS_FLAGS";
  return {
    ok: true,
    verdict,
    score,
    hostname: host,
    message: verdict === "NO_OBVIOUS_FLAGS"
      ? "No obvious indicators were found by this limited URL-text check."
      : "One or more URL indicators need review. This is not a determination that the site is malicious.",
    flags,
    limitations: [
      "The destination was not contacted; no DNS, reputation, malware, or certificate check was performed.",
      "Redirects were not followed and shortened URLs were not expanded.",
      "A low indicator score does not prove that a link is safe; a high score does not prove fraud."
    ]
  };
}

module.exports = { analyzeSafeLink, isPrivateHost };
