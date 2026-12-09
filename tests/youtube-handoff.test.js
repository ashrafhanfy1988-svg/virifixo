"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const { extractVideoId, toVerificationRequest } = require("../lib/youtube-handoff");

const ID = "dQw4w9WgXcQ";

test("normalizes standard, short, shorts, embed and live YouTube video URLs", () => {
  const urls = [
    "https://www.youtube.com/watch?v=" + ID,
    "https://youtu.be/" + ID + "?si=tracking",
    "https://youtube.com/shorts/" + ID,
    "https://m.youtube.com/embed/" + ID,
    "https://www.youtube.com/live/" + ID + "/"
  ];

  for (const url of urls) assert.equal(extractVideoId(url), ID);
});

test("rejects non-YouTube, deceptive, insecure and credential-bearing URLs", () => {
  const invalid = [
    "http://www.youtube.com/watch?v=" + ID,
    "https://youtube.com.attacker.example/watch?v=" + ID,
    "https://attacker-youtube.com/watch?v=" + ID,
    "https://youtube.com@attacker.example/watch?v=" + ID,
    "https://user:pass@youtube.com/watch?v=" + ID,
    "https://youtube.com:443/watch?v=" + ID,
    "javascript:alert(1)",
    "not a url"
  ];

  for (const url of invalid) assert.throws(() => extractVideoId(url), TypeError);
});

test("rejects malformed, ambiguous and unsupported video paths", () => {
  const invalid = [
    "https://www.youtube.com/watch?v=" + ID + "&v=abcdefghijk",
    "https://youtu.be/" + ID + "/extra",
    "https://youtu.be//" + ID,
    "https://youtu.be///" + ID,
    "https://www.youtube.com/playlist?list=PL1234567890",
    "https://www.youtube.com/watch",
    "https://www.youtube.com/watch?v=short",
    "https://www.youtube.com/shorts/" + ID + "/extra",
    "https://www.youtube.com/channel/UC1234567890123456789012"
  ];

  for (const url of invalid) assert.throws(() => extractVideoId(url), TypeError);
});

test("rejects missing, malformed or oversized URL input", () => {
  for (const value of [undefined, null, 12, "", "x".repeat(2049)]) {
    assert.throws(() => extractVideoId(value), TypeError);
  }
});

test("converts only the minimal approved YouTube video handoff into the existing API shape", () => {
  const result = toVerificationRequest({
    sourcePlatform: "youtube",
    resourceType: "video",
    resourceUrl: "https://youtu.be/" + ID + "?feature=shared",
    invocationId: "opaque-example"
  });

  assert.deepEqual(result, {
    type: "video",
    url: "https://www.youtube.com/watch?v=" + ID
  });
  assert.equal(Object.isFrozen(result), true);
});

test("does not accept external consent claims or unsupported source/resource types", () => {
  assert.throws(() => toVerificationRequest({
    sourcePlatform: "other",
    resourceType: "video",
    resourceUrl: "https://youtu.be/" + ID
  }), /sourcePlatform/);

  assert.throws(() => toVerificationRequest({
    sourcePlatform: "youtube",
    resourceType: "channel",
    resourceUrl: "https://youtu.be/" + ID
  }), /resourceType/);

  // Even if a caller claims consent, the adapter returns no consent field.
  const result = toVerificationRequest({
    sourcePlatform: "youtube",
    resourceType: "video",
    resourceUrl: "https://youtu.be/" + ID,
    consentState: true
  });
  assert.equal("consentState" in result, false);
});
