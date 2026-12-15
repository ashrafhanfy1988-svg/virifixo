"use strict";

const { domainToASCII } = require("node:url");
const { isIP } = require("node:net");

const SHORTENERS = new Set([
  "bit.ly", "t.co", "tinyurl.com", "goo.gl", "ow.ly", "is.gd",
  "buff.ly", "cutt.ly", "rb.gy", "shorturl.at", "lnkd.in"
]);
const BRAND_BAIT = /(?:paypal|microsoft|apple|google|amazon|facebook|instagram|whatsapp|bank|wallet|support|secure|login|verify)/i;
const SUSPICIOUS_TLDS = new Set(["zip", "mov", "top", "click", "work", "country", "gq", "tk", "ml", "cf"]);

function isPrivateIp(host) {
  const version = isIP(host);
  if (version === 4) {
    const p = host.split(".").map(Number);
    return p[0] === 10 || p[0] === 127 || p[0] === 0 ||
      (p[0] === 169 && p[1] === 254) ||
      (p[0] === 172 && p[1] >= 16 && p[1] <= 31) ||
      (p[0] === 192 && p[1] === 168) || p[0] >= 224;
  }
  if (version === 6) {
    const h = host.toLowerCase();
    return h === "::1" || h === "::" || h.startsWith("fc") ||
      h.startsWith("fd") || h.startsWith("fe80:") || h.startsWith("::ffff:127.");
  }
  return false;
}

function analyzeSafeLink(input) {
  if (typeof input !== "string" || input.length < 1 || input.length > 2048) {
    const error = new Error("URL must be a non-empty string no longer than 2048 characters.");
    error.status = 400;
    throw error;
  }

  let url;
  try { url = new URL(input); }
  catch {
    const error = new Error("Enter a valid absolute URL.");
    error.status = 400;
    throw error;
  }

  if (!["http:", "https:"].includes(url.protocol)) {
    const error = new Error("Only HTTP and HTTPS URLs can be reviewed.");
    error.status = 400;
    throw error;
  }
  if (url.username || url.password) {
    const error = new Error("URLs containing embedded username or password are rejected.");
    error.status = 400;
    throw error;
  }

  const host = url.hostname.toLowerCase().replace(/^\[|\]$/g, "");
  if (!host || host.length > 253) {
    const error = new Error("The URL hostname is invalid.");
    error.status = 400;
    throw error;
  }

  const asciiHost = domainToASCII(host);
  if (!asciiHost) {
    const error = new Error("The internationalized hostname could not be normalized.");
    error.status = 400;
    throw error;
  }

  const findings = [];
  let score = 0;
  const add = (code, severity, points, message) => {
    if (!findings.some(item => item.code === code)) {
      findings.push({ code, severity, message });
      score += points;
    }
  };

  if (url.protocol === "http:") add("unencrypted_http", "medium", 15, "The connection does not use HTTPS.");
  if (/[^\\x00-\\x7F]/.test(input) || asciiHost !== host) add("internationalized_domain", "medium", 20, "The hostname contains internationalized characters; check for lookalike characters.");
  if (asciiHost.includes("xn--")) add("punycode_hostname", "medium", 20, "The hostname contains a punycode label.");
  if (isIP(host)) {
    add("ip_address_host", "medium", 20, "The URL uses an IP address instead of a domain name.");
    if (isPrivateIp(host)) add("private_or_local_ip", "high", 45, "The URL points to a private, loopback, or link-local IP address.");
  }
  if (host === "localhost" || host.endsWith(".localhost") || host.endsWith(".local")) {
    add("local_hostname", "high", 45, "The hostname appears to be local or device-specific.");
  }
  if (url.port && !["80", "443"].includes(url.port)) {
    add("nonstandard_port", "low", 10, "The URL uses a non-standard web port.");
  }
  if (SHORTENERS.has(asciiHost)) add("url_shortener", "medium", 20, "The domain is a known URL-shortening service; the final destination is not checked.");
  const labels = asciiHost.split(".");
  if (labels.length > 4) add("many_subdomains", "low", 10, "The hostname contains an unusually large number of subdomains.");
  if (labels.length >= 2 && BRAND_BAIT.test(labels.slice(0, -1).join("."))) {
    add("brand_like_subdomain", "medium", 15, "A brand or account-related term appears in a subdomain; verify the registrable domain.");
  }
  const tld = labels[labels.length - 1];
  if (SUSPICIOUS_TLDS.has(tld)) add("higher_abuse_tld_signal", "low", 10, "The top-level domain is sometimes associated with elevated abuse; this alone does not establish risk.");
  if (url.href.length > 512) add("long_url", "low", 5, "The URL is unusually long.");
  if (/%(?:00|0d|0a)/i.test(url.href)) add("encoded_control_characters", "medium", 15, "The URL contains encoded control characters.");
  if (/@/.test(url.pathname)) add("at_sign_in_path", "low", 5, "The path contains an at-sign that may be used to confuse readers.");

  score = Math.min(100, score);
  const risk = score >= 50 ? "high" : score >= 20 ? "elevated" : "low";
  return {
    ok: true,
    product: "VIRIFIXO SafeLink",
    mode: "offline_heuristic",
    risk,
    verdict: risk === "high" ? "HIGH_RISK" : risk === "elevated" ? "REVIEW" : "NO_STRONG_WARNING",
    message: risk === "high" ? "Multiple or serious structural warning indicators were found." : risk === "elevated" ? "Some structural warning indicators were found; verify the destination independently." : "No strong structural warning was found in this limited review.",
    flags: findings.map(item => ({ ...item, detail: item.message })),
    limitations: ["Destination reputation is not checked.", "DNS is not resolved and redirects are not followed.", "Page content and downloaded files are not scanned.", "This is not antivirus and cannot guarantee safety."],
    score,
    hostname: asciiHost,
    protocol: url.protocol.slice(0, -1),
    findings,
    checked: ["URL syntax", "hostname normalization", "selected structural warning patterns"],
    not_checked: ["destination reputation", "DNS resolution", "redirect chain", "page content", "downloaded files", "antivirus or malware signatures"],
    recommendation: risk === "high"
      ? "Do not open unless you independently verify the destination."
      : risk === "elevated"
        ? "Verify the exact domain through a trusted independent source before opening."
        : "No strong structural warning was found; this does not prove the destination is safe."
  };
}

module.exports = { analyzeSafeLink, isPrivateIp };
