"use strict";
(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  if (root) root.VIRIFIXODocumentProfiles = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  // Empty until an official authority source and its current requirements are verified.
  const profiles = Object.freeze([]);
  function listProfiles() { return profiles.slice(); }
  function resolveProfile({ country, authority, documentType } = {}) {
    if (!country || !authority || !documentType) return { status: "PROFILE_NOT_SELECTED", profile: null };
    const match = profiles.find(profile => profile.countryCode === country && profile.authorityId === authority && profile.documentType === documentType);
    return match ? { status: "OFFICIAL_PROFILE_AVAILABLE", profile: match } : { status: "OFFICIAL_PROFILE_UNAVAILABLE", profile: null };
  }
  return Object.freeze({ listProfiles, resolveProfile });
});
