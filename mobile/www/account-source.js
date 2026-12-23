"use strict";
(function (root) {
  const DOMAINS = {
    Facebook: ["facebook.com", "fb.com", "fb.watch"],
    WhatsApp: ["whatsapp.com", "wa.me"]
  };
  function clean(value, max) {
    return String(value || "").replace(/[\u0000-\u001f\u007f]/g, " ").trim().slice(0, max);
  }
  function capture(input) {
    const platform = input && input.platform;
    if (!Object.prototype.hasOwnProperty.call(DOMAINS, platform)) {
      return { ok: false, error: "Choose Facebook or WhatsApp." };
    }
    const raw = clean(input.url, 2048);
    if (!raw) return { ok: false, error: "A public profile or post URL is required." };
    let parsed;
    try { parsed = new URL(raw); } catch { return { ok: false, error: "The URL is invalid." }; }
    const host = parsed.hostname.toLowerCase().replace(/^www\./, "");
    const allowed = DOMAINS[platform].some(domain => host === domain || host.endsWith("." + domain));
    if (parsed.protocol !== "https:" || parsed.username || parsed.password || parsed.port || !allowed) {
      return { ok: false, error: "Use an HTTPS URL from the selected platform only." };
    }
    const safeUrl = parsed.origin + parsed.pathname;
    const redacted = Boolean(parsed.search || parsed.hash);
    const displayName = clean(input.displayName, 120);
    const description = clean(input.description, 500);
    const observedAt = input.observedAt || new Date().toISOString();
    return {
      ok: true,
      record: {
        platform,
        url: safeUrl,
        queryOrFragmentRemoved: redacted,
        collectionMethod: "PROVIDED_BY_USER",
        observedAt,
        displayName: displayName || null,
        description: description || null,
        identityStatus: "NOT_VERIFIED",
        privateDataStatus: "NOT_ACCESSED"
      }
    };
  }
  const api = { capture };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  if (root) root.VIRIFIXOAccountSource = api;
})(typeof window !== "undefined" ? window : globalThis);
