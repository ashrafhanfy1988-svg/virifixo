"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const { parseYouTubeUrl } = require("../lib/youtube-url");

test("parses standard YouTube watch URLs", () => {
  assert.deepEqual(parseYouTubeUrl("video", "https://www.youtube.com/watch?v=abcdefghijk"), { id: "abcdefghijk" });
});

test("parses youtu.be, Shorts, embed, and live video URLs", () => {
  for (const url of [
    "https://youtu.be/abcdefghijk",
    "https://youtube.com/shorts/abcdefghijk",
    "https://youtube.com/embed/abcdefghijk",
    "https://youtube.com/live/abcdefghijk",
    "https://www.youtube-nocookie.com/embed/abcdefghijk"
  ]) {
    assert.deepEqual(parseYouTubeUrl("video", url), { id: "abcdefghijk" });
  }
});

test("parses supported channel URL formats", () => {
  assert.deepEqual(parseYouTubeUrl("channel", "https://www.youtube.com/@example_handle"), { forHandle: "example_handle" });
  assert.deepEqual(parseYouTubeUrl("channel", "https://youtube.com/channel/UC1234567890123456789012"), { id: "UC1234567890123456789012" });
  assert.deepEqual(parseYouTubeUrl("channel", "https://youtube.com/user/example"), { forUsername: "example" });
});

test("rejects insecure, deceptive, credentialed, and unsupported URLs", () => {
  for (const url of [
    "http://youtube.com/watch?v=abcdefghijk",
    "https://youtube.com.evil.test/watch?v=abcdefghijk",
    "https://user:pass@youtube.com/watch?v=abcdefghijk",
    "https://youtube.com:8443/watch?v=abcdefghijk",
    "https://youtu.be/not-a-video-id",
    "https://youtu.be/abcdefghijk/extra",
    "https://youtube.com/shorts/abcdefghijk/extra",
    "https://youtube.com/embed/abcdefghijk/extra",
    "https://youtube.com/live/abcdefghijk/extra",
    "https://youtube.com/c/custom-channel"
  ]) {
    assert.throws(() => parseYouTubeUrl(url.includes("custom-channel") ? "channel" : "video", url));
  }
});

test("rejects unknown request types and oversized input", () => {
  assert.throws(() => parseYouTubeUrl("playlist", "https://youtube.com/watch?v=abcdefghijk"));
  assert.throws(() => parseYouTubeUrl("video", "x".repeat(2049)));
});

test("accepts privacy-enhanced embed URLs only for video checks", () => {
  assert.deepEqual(
    parseYouTubeUrl("video", "https://www.youtube-nocookie.com/embed/abcdefghijk"),
    { id: "abcdefghijk" }
  );
  assert.throws(() => parseYouTubeUrl("video", "https://youtube-nocookie.com/watch?v=abcdefghijk"));
  assert.throws(() => parseYouTubeUrl("video", "https://youtube-nocookie.com/embed/abcdefghijk/extra"));
  assert.deepEqual(parseYouTubeUrl("video", "https://www.youtube-nocookie.com/embed/abcdefghijk/"), { id: "abcdefghijk" });
  assert.throws(() => parseYouTubeUrl("channel", "https://youtube-nocookie.com/@example"));
});
