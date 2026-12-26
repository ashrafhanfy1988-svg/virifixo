"use strict";
(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  if (root) root.VIRIFIXODocumentProfiles = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  // Official Saudi eVisa tourist-photo requirements, checked against the live official portal.
  // Face position, age of photo, background and lighting remain human-review items.
  const profiles = Object.freeze([
    Object.freeze({
      id: "SA-EVISA-TOURIST-PHOTO-2026-12",
      countryCode: "SA",
      countryName: "Saudi Arabia",
      authorityId: "saudi_tourist_evisa",
      authorityName: "Saudi eVisa official portal",
      documentType: "tourist_evisa_photo",
      documentTypeName: "Saudi tourist eVisa photo",
      source: "https://visa.visitsaudi.com/Home/PhotoSpecifications",
      sourceUpdatedAt: "2026-12-26",
      sourceTitle: "Saudi eVisa — Photo Specifications",
      photo: Object.freeze({ width: 200, height: 200, minBytes: 5120, maxBytes: 102400, background: "white" }),
      machineChecks: Object.freeze(["exact_pixel_dimensions", "file_size_range"]),
      humanReview: Object.freeze(["white_plain_background", "face_centered", "face_coverage_70_to_80_percent", "head_and_eyes_forward", "no_background_shadows", "single_person_no_objects", "photo_taken_within_six_months", "headwear_exception_if_applicable"]),
      notMachineVerified: Object.freeze(["face_coverage", "background_colour_or_pattern", "shadows", "photo_age", "identity_match", "document_authenticity"])
    })
  ]);
  function listProfiles() { return profiles.slice(); }
  function resolveProfile({ country, authority, documentType } = {}) {
    if (!country || !authority || !documentType) return { status: "PROFILE_NOT_SELECTED", profile: null };
    const match = profiles.find(profile => profile.countryCode === country && profile.authorityId === authority && profile.documentType === documentType);
    return match ? { status: "OFFICIAL_PROFILE_AVAILABLE", profile: match } : { status: "OFFICIAL_PROFILE_UNAVAILABLE", profile: null };
  }
  return Object.freeze({ listProfiles, resolveProfile });
});
