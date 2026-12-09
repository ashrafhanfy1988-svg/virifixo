"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs/promises");
const path = require("node:path");

test("YouTube handoff pre-fills the video field without auto-submitting", async () => {
  const app = await fs.readFile(path.join(process.cwd(), "public", "app.js"), "utf8");
  const start = app.indexOf("function initializeYoutubeVideoHandoff");
  const end = app.indexOf("initializeYoutubeVideoHandoff();", start);
  assert.ok(start >= 0 && end > start, "handoff initializer must exist");
  const handoff = app.slice(start, end);

  assert.match(handoff, /new URLSearchParams\(window\.location\.search\)\.get\("video"\)/);
  assert.match(handoff, /\["youtube\.com", "m\.youtube\.com", "youtu\.be"\]/);
  assert.match(handoff, /getAll\("v"\)/);
  assert.match(handoff, /\[A-Za-z0-9_-\]\{11\}/);
  assert.match(handoff, /\$\("video"\)\.value\s*=\s*"https:\/\/www\.youtube\.com\/watch\?v="/);
  assert.match(handoff, /accept the policies/);
  assert.doesNotMatch(handoff, /fetch\s*\(|\$\("verify"\)\.click/);
});
