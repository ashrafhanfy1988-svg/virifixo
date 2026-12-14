(function(root) {
  "use strict";
  const ALLOWED_THUMBNAIL_HOSTS = new Set([
    "i.ytimg.com",
    "yt3.ggpht.com",
    "yt3.googleusercontent.com"
  ]);
  function isTrustedYoutubeThumbnailUrl(value) {
    if (typeof value !== "string" || value.length === 0 || value.length > 2048) return false;
    try {
      const url = new URL(value);
      return url.protocol === "https:" &&
        ALLOWED_THUMBNAIL_HOSTS.has(url.hostname.toLowerCase()) &&
        !url.username && !url.password && !url.port && !url.hash;
    } catch { return false; }
  }
  if (typeof module !== "undefined" && module.exports) module.exports = { isTrustedYoutubeThumbnailUrl };
  if (root) root.VIRIFIXO = Object.assign(root.VIRIFIXO || {}, { isTrustedYoutubeThumbnailUrl });
})(typeof window !== "undefined" ? window : null);
