"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const { parse } = require("../lib/youtube-url");

const VIDEO_ID = "dQw4w9WgXcQ";
const CHANNEL_ID = "UC1234567890123456789012";

test("accepts supported YouTube video URL formats", () => {
  for (const url of [
    `https://www.youtube.com/watch?v=${VIDEO_ID}`,
    `https://youtu.be/${VIDEO_ID}`,
    `https://m.youtube.com/shorts/${VIDEO_ID}`,
    `https://youtube.com/embed/${VIDEO_ID}`,
    `https://youtube.com/live/${VIDEO_ID}`
  ]) assert.deepEqual(parse("video", url), { id: VIDEO_ID });
});

test("accepts supported public channel URL formats", () => {
  assert.deepEqual(parse("channel", `https://youtube.com/channel/${CHANNEL_ID}`), { id: CHANNEL_ID });
  assert.deepEqual(parse("channel", "https://www.youtube.com/@virifixo"), { forHandle: "virifixo" });
  assert.deepEqual(parse("channel", "https://youtube.com/user/example_name"), { forUsername: "example_name" });
});

test("rejects non-HTTPS, foreign hosts, ports, and embedded credentials", () => {
  for (const url of [
    `http://youtube.com/watch?v=${VIDEO_ID}`,
    `https://youtube.com.evil.test/watch?v=${VIDEO_ID}`,
    `https://youtube.com:444/watch?v=${VIDEO_ID}`,
    `https://user:pass@youtube.com/watch?v=${VIDEO_ID}`,
    `https://youtube-nocookie.com/embed/${VIDEO_ID}`
  ]) assert.throws(() => parse("video", url));
});

test("rejects malformed video identifiers and unsupported input", () => {
  for (const value of ["", null, 42, "not a URL", "https://youtu.be/short", "https://youtube.com/watch?v=bad"]) {
    assert.throws(() => parse("video", value));
  }
  assert.throws(() => parse("video", "https://youtube.com/watch?v=" + "a".repeat(2049)));
});

test("rejects video links as channel inputs and unsupported custom channel URLs", () => {
  assert.throws(() => parse("channel", `https://youtu.be/${VIDEO_ID}`), /قناة وليس رابط فيديو/);
  assert.throws(() => parse("channel", "https://youtube.com/c/customname"), /يدعم فحص القنوات/);
});

test("rejects unknown verification types through the channel validation path", () => {
  assert.throws(() => parse("other", "https://youtube.com/@virifixo"));
});
