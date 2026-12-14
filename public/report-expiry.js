(function(root) {
  "use strict";
  const MAX_TIMEOUT_MS = 2147483647;
  function getSafeExpiryDelay(remainingMs) {
    if (typeof remainingMs !== "number" || !Number.isFinite(remainingMs)) return 0;
    return Math.min(Math.max(0, Math.ceil(remainingMs)), MAX_TIMEOUT_MS);
  }
  if (typeof module !== "undefined" && module.exports) {
    module.exports = { getSafeExpiryDelay, MAX_TIMEOUT_MS };
  }
  if (root) {
    root.VIRIFIXO = Object.assign(root.VIRIFIXO || {}, { getSafeExpiryDelay });
  }
})(typeof window !== "undefined" ? window : null);
