"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const engine = require("../engine.js");
const profiles = require("../profiles.js");

test("official profile registry contains only the sourced Saudi tourist eVisa photo profile", () => {
  const result = profiles.resolveProfile({ country: "SA", authority: "saudi_tourist_evisa", documentType: "tourist_evisa_photo" });
  assert.equal(result.status, "OFFICIAL_PROFILE_AVAILABLE");
  assert.equal(result.profile.photo.width, 200);
  assert.equal(result.profile.photo.height, 200);
  assert.equal(result.profile.photo.minBytes, 5120);
  assert.equal(result.profile.photo.maxBytes, 102400);
  assert.match(result.profile.source, /^https:\/\/visa\.visitsaudi\.com\//);
  assert.equal(profiles.resolveProfile({ country: "SA", authority: "example", documentType: "passport" }).status, "OFFICIAL_PROFILE_UNAVAILABLE");
});
test("file validation accepts supported image types and rejects unsupported inputs", () => {
  assert.equal(engine.validateFile({ type: "image/jpeg", size: 1024 }).result.status, "PASS");
  assert.equal(engine.validateFile({ type: "application/pdf", size: 1024 }).result.status, "NOT_SUPPORTED");
  assert.equal(engine.validateFile({ type: "image/png", size: engine.MAX_FILE_BYTES + 1 }).result.status, "LIMIT_EXCEEDED");
  assert.equal(engine.validateFile(null).result.status, "ERROR");
});
test("dimensions are measured but not called officially compliant without a sourced profile", () => {
  const result = engine.inspectDimensions({ width: 600, height: 800 }, null);
  assert.equal(result.status, "MEASURED_ONLY");
  assert.equal(result.evidence.width, 600);
});
test("Saudi tourist eVisa dimensions are checked against official 200 by 200 pixel profile", () => {
  const profile = profiles.resolveProfile({ country: "SA", authority: "saudi_tourist_evisa", documentType: "tourist_evisa_photo" }).profile;
  assert.equal(engine.inspectDimensions({ width: 200, height: 200 }, profile).status, "PASS");
  assert.equal(engine.inspectDimensions({ width: 600, height: 800 }, profile).status, "FAIL");
});
test("Saudi tourist eVisa file-size range is checked against official profile", () => {
  const profile = profiles.resolveProfile({ country: "SA", authority: "saudi_tourist_evisa", documentType: "tourist_evisa_photo" }).profile;
  assert.equal(engine.inspectFileAgainstProfile({ size: 5120 }, profile).status, "PASS");
  assert.equal(engine.inspectFileAgainstProfile({ size: 102400 }, profile).status, "PASS");
  assert.equal(engine.inspectFileAgainstProfile({ size: 102401 }, profile).status, "FAIL");
});
test("missing dimensions are disclosed as not tested", () => {
  assert.equal(engine.inspectDimensions(null, null).status, "NOT_TESTED");
});
test("EXIF metadata is described as observed, not verified", () => {
  const result = engine.inspectMetadata({ Make: "Example", DateTimeOriginal: "2026:01:01 10:00:00" });
  assert.equal(result.status, "OBSERVED_NOT_VERIFIED");
  assert.equal(result.evidence.authenticity, "NOT_ESTABLISHED");
  assert.match(result.summary, /can be edited or removed/);
});
test("EXIF GPS coordinates are never exposed in report evidence", () => {
  const result = engine.inspectMetadata({ GPSLatitude: "24.7136", GPSLongitude: "46.6753" });
  assert.equal(result.status, "OBSERVED_NOT_VERIFIED");
  assert.equal(result.evidence.fields.GPS, "PRESENT — exact coordinates withheld from the report");
  assert.equal(JSON.stringify(result).includes("24.7136"), false);
  assert.equal(JSON.stringify(result).includes("46.6753"), false);
});
test("metadata with no supported fields is reported as unavailable", () => {
  assert.equal(engine.inspectMetadata({ UnknownTag: "value" }).status, "NOT_AVAILABLE");
});
test("report does not claim document authenticity or official photo compliance", () => {
  const report = engine.buildReport({ file: { type: "image/jpeg", size: 12000 }, dimensions: { width: 600, height: 800 }, metadata: { Model: "Example" }, selection: { country: "SA", authority: "unknown", documentType: "passport" } });
  assert.equal(report.outcome, "PARTIAL_REVIEW");
  assert.equal(report.checks.find(item => item.id === "dimensions").status, "MEASURED_ONLY");
  assert.equal(report.checks.find(item => item.id === "official_profile").status, "NOT_VERIFIED");
  assert.ok(report.limitations.some(item => item.includes("identity-document authenticity")));
  assert.ok(report.limitations.some(item => item.includes("EXIF metadata")));
});
test("SHA-256 helper fingerprints exact bytes and reports its scope", async () => {
  const { webcrypto } = require("node:crypto"), bytes = new TextEncoder().encode("VIRIFIXO evidence");
  const file = { size: bytes.length, arrayBuffer: async () => bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) };
  const result = await engine.calculateSha256(file, webcrypto);
  assert.equal(result.status, "CALCULATED");
  assert.equal(result.hash.length, 64);
  assert.match(result.summary, /does not prove authorship or authenticity/);
});
test("SHA-256 does not read files over the configured limit", async () => {
  let read = false;
  const result = await engine.calculateSha256({ size: engine.MAX_FILE_BYTES + 1, arrayBuffer: async () => { read = true; return new ArrayBuffer(0); } }, require("node:crypto").webcrypto);
  assert.equal(result.status, "NOT_CALCULATED");
  assert.equal(read, false);
});
