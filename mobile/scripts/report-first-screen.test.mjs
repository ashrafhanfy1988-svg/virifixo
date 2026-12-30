import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const app = readFileSync(new URL("../www/app.js", import.meta.url), "utf8");

test("YouTube-only report leads with the actual scope of the check", () => {
  assert.match(app, /PUBLIC VIDEO METADATA ONLY — SAFETY AND AUTHENTICITY NOT VERIFIED/);
  assert.match(app, /does not scan the video or link for malware, or detect AI edits/);
  assert.match(app, /PUBLIC CHANNEL DETAILS ONLY — ACCOUNT OWNERSHIP NOT VERIFIED/);
});

test("local media report does not imply antivirus or AI analysis", () => {
  assert.match(app, /FILE REVIEW ONLY — VIRUS AND AI SCANS NOT PERFORMED/);
  assert.match(app, /No antivirus or AI-manipulation detector ran/);
});

test("source card presents useful public publisher facts instead of a generic identified label", () => {
  assert.match(app, /Published by: /);
  assert.match(app, /Published on: /);
  assert.match(app, /These are public platform details, not proof of account ownership or original authorship/);
});

test("limited URL clear state requires an exact limited-clear verdict", () => {
  assert.match(app, /const limitedUrlClear=hasUrlReview&&limitedClear;/);
  assert.match(app, /const safetyTone=dangerVerdict\?"danger":warningVerdict\?"warning":"unknown";/);
  assert.match(app, /parsedVerdicts\.includes\("SAFE"\)/);
  assert.match(app, /parsedVerdicts\.includes\("NO_OBVIOUS_FLAGS"\)/);
});
