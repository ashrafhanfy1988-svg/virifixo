"use strict";
(function (root, factory) {
  const profiles = typeof module === "object" && module.exports ? require("./profiles.js") : root.VIRIFIXODocumentProfiles;
  const api = factory(profiles);
  if (typeof module === "object" && module.exports) module.exports = api;
  if (root) root.VIRIFIXODocumentVerification = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function (profilesApi) {
  const MAX_FILE_BYTES = 20 * 1024 * 1024;
  const ALLOWED_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);
  function check(id, status, summary, evidence = {}) { return { id, status, summary, evidence }; }
  function validateFile(file) {
    if (!file || !Number.isFinite(file.size) || file.size <= 0) return { ok: false, result: check("file", "ERROR", "No valid image file was provided.") };
    if (!ALLOWED_TYPES.has(String(file.type || "").toLowerCase())) return { ok: false, result: check("file", "NOT_SUPPORTED", "Only JPEG, PNG and WebP image files are supported.", { type: file.type || "unknown" }) };
    if (file.size > MAX_FILE_BYTES) return { ok: false, result: check("file", "LIMIT_EXCEEDED", "Image exceeds the 20 MB local review limit.", { sizeBytes: file.size, limitBytes: MAX_FILE_BYTES }) };
    return { ok: true, result: check("file", "PASS", "Image file type and size are within the local review limits.", { type: file.type, sizeBytes: file.size }) };
  }
  function inspectFileAgainstProfile(file, profile) {\n    if (!profile || !profile.photo || !profile.photo.minBytes || !profile.photo.maxBytes) return check("profile_file_size", "NOT_VERIFIED", "No official file-size range is available for the selected profile.");\n    if (!file || !Number.isFinite(file.size)) return check("profile_file_size", "NOT_TESTED", "File size was not available.");\n    const pass = file.size >= profile.photo.minBytes && file.size <= profile.photo.maxBytes;\n    return check("profile_file_size", pass ? "PASS" : "FAIL", pass ? "File size is within the selected official profile range." : "File size is outside the selected official profile range.", { sizeBytes: file.size, minBytes: profile.photo.minBytes, maxBytes: profile.photo.maxBytes, profileId: profile.id, source: profile.source, sourceUpdatedAt: profile.sourceUpdatedAt });\n  }\n  function inspectDimensions(dimensions, profile) {
    if (!dimensions || !Number.isInteger(dimensions.width) || !Number.isInteger(dimensions.height) || dimensions.width <= 0 || dimensions.height <= 0) return check("dimensions", "NOT_TESTED", "Image dimensions were not supplied by the image decoder.");
    const evidence = { width: dimensions.width, height: dimensions.height };
    if (!profile || !profile.photo || !profile.photo.width || !profile.photo.height) return check("dimensions", "MEASURED_ONLY", "Dimensions were measured, but no verified official photo specification is available.", evidence);
    const expected = profile.photo, matches = dimensions.width === expected.width && dimensions.height === expected.height;
    return check("dimensions", matches ? "PASS" : "FAIL", matches ? "Image dimensions match the selected official profile." : "Image dimensions do not match the selected official profile.", { ...evidence, expectedWidth: expected.width, expectedHeight: expected.height, profileId: profile.id, source: profile.source, sourceUpdatedAt: profile.sourceUpdatedAt });
  }
  function inspectMetadata(metadata) {
    if (!metadata || typeof metadata !== "object" || Object.keys(metadata).length === 0) return check("metadata", "NOT_AVAILABLE", "No supported EXIF metadata was available.");
    const fields = {};
    for (const key of ["Make", "Model", "DateTimeOriginal", "CreateDate", "ModifyDate", "Orientation"]) {
      const value = metadata[key];
      if (value !== undefined && value !== null && String(value).length <= 256) fields[key] = String(value);
    }
    const gpsPresent = metadata.GPSLatitude !== undefined || metadata.GPSLongitude !== undefined;
    if (Object.keys(fields).length === 0 && !gpsPresent) return check("metadata", "NOT_AVAILABLE", "No supported EXIF metadata fields were available.");
    if (gpsPresent) fields.GPS = "PRESENT — exact coordinates withheld from the report";
    return check("metadata", "OBSERVED_NOT_VERIFIED", "Metadata fields were observed; EXIF values can be edited or removed and do not prove capture time, location or authenticity.", { fields, authenticity: "NOT_ESTABLISHED" });
  }
  function inspectProfileSelection(selection) {
    const resolved = profilesApi.resolveProfile(selection || {});
    if (resolved.status === "OFFICIAL_PROFILE_AVAILABLE") return check("official_profile", "PROFILE_AVAILABLE", "A sourced official profile was selected.", { profileId: resolved.profile.id, source: resolved.profile.source, sourceUpdatedAt: resolved.profile.sourceUpdatedAt });
    return check("official_profile", "NOT_VERIFIED", "Official compliance was not verified because no sourced profile is available for this authority and document type.");
  }
  function buildReport({ file, dimensions, metadata, selection } = {}) {
    const validation = validateFile(file), profileResult = profilesApi.resolveProfile(selection || {}), profile = profileResult.profile;
    const checks = [validation.result, inspectDimensions(dimensions, profile), inspectFileAgainstProfile(file, profile), inspectMetadata(metadata), inspectProfileSelection(selection)];
    const blocking = checks.some(item => ["ERROR", "FAIL", "LIMIT_EXCEEDED", "NOT_SUPPORTED"].includes(item.status));
    return {
      schemaVersion: "1.0", product: "VIRIFIXO", module: "Official Document & Immigration Photo Verification",
      outcome: blocking ? "ACTION_REQUIRED" : "PARTIAL_REVIEW",
      nextAction: blocking ? "Resolve the file validation issue before continuing." : "Check the destination authority's current official requirements; this review does not certify document validity or official photo compliance.",
      checks,
      limitations: [
        "No identity-document authenticity or security-feature verification is performed.",
        "No face matching, liveness, biometric comparison or forgery detector is integrated.",
        "EXIF metadata is user-editable and is not proof of capture time or location.",
        "SHA-256, when calculated separately, identifies exact file bytes only and does not prove authenticity.",
        "Official photo compliance is not verified without a current, source-backed authority profile.",
        "Image MIME type is browser-reported; file-signature (magic-byte) validation is not yet implemented."
      ]
    };
  }
  async function calculateSha256(file, cryptoProvider) {
    const provider = cryptoProvider || (typeof crypto !== "undefined" ? crypto : null);
    if (!provider || !provider.subtle || !file || typeof file.arrayBuffer !== "function") return { status: "NOT_AVAILABLE", hash: null, summary: "SHA-256 could not be calculated in this environment." };
    if (!Number.isFinite(file.size) || file.size <= 0 || file.size > MAX_FILE_BYTES) return { status: "NOT_CALCULATED", hash: null, summary: "SHA-256 was not calculated because the file is empty or exceeds the 20 MB document-review limit." };
    const digest = await provider.subtle.digest("SHA-256", await file.arrayBuffer());
    const hash = Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, "0")).join("");
    return { status: "CALCULATED", algorithm: "SHA-256", hash, summary: "Fingerprint of the exact inspected file bytes; this does not prove authorship or authenticity." };
  }
  return Object.freeze({ MAX_FILE_BYTES, ALLOWED_TYPES: Object.freeze(Array.from(ALLOWED_TYPES)), validateFile, inspectDimensions, inspectFileAgainstProfile, inspectMetadata, inspectProfileSelection, buildReport, calculateSha256 });
});
