"use strict";

(function attachSafeLinkPrivacy(root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  if (root) root.VIRIFIXOSafeLinkPrivacy = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function createSafeLinkPrivacy() {
  const SENSITIVE_PARAMETER_NAMES = new Set([
    "token", "access_token", "refresh_token", "id_token", "session",
    "sessionid", "auth", "auth_token", "code", "key", "api_key",
    "apikey", "client_secret", "password", "secret", "jwt",
    "sig", "signature", "x-amz-signature", "x-amz-credential",
    "x-amz-security-token", "code_verifier", "state", "nonce",
    "session_token", "oauth_token", "private_key", "client_assertion",
    "assertion", "samlresponse", "saml_request"
  ]);

  function redactParameterString(value) {
    const params = new URLSearchParams(value);
    let changed = false;
    for (const key of [...params.keys()]) {
      if (SENSITIVE_PARAMETER_NAMES.has(key.toLowerCase())) {
        params.set(key, "[REDACTED]");
        changed = true;
      }
    }
    return { value: changed ? params.toString() : value, changed };
  }

  function redactSensitiveUrl(input) {
    let url;
    try { url = new URL(input); }
    catch { return { ok:false, url:null, redacted:false }; }

    // Never forward URLs that embed HTTP Basic credentials.
    if (url.username || url.password) {
      return { ok:false, url:null, redacted:false };
    }

    let redacted = false;
    for (const key of [...url.searchParams.keys()]) {
      if (SENSITIVE_PARAMETER_NAMES.has(key.toLowerCase())) {
        url.searchParams.set(key, "[REDACTED]");
        redacted = true;
      }
    }

    if (url.hash.length > 1) {
      const fragment = url.hash.slice(1);
      const queryIndex = fragment.indexOf("?");
      if (queryIndex >= 0) {
        const prefix = fragment.slice(0, queryIndex + 1);
        const result = redactParameterString(fragment.slice(queryIndex + 1));
        if (result.changed) {
          url.hash = prefix + result.value;
          redacted = true;
        }
      } else {
        const result = redactParameterString(fragment);
        if (result.changed) {
          url.hash = result.value;
          redacted = true;
        }
      }
    }
    return { ok:true, url:url.href, redacted };
  }

  return { SENSITIVE_PARAMETER_NAMES, redactSensitiveUrl };
});
