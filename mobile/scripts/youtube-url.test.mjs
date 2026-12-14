import fs from "node:fs";
import test from "node:test";
import assert from "node:assert/strict";

const html = fs.readFileSync(new URL("../www/index.html", import.meta.url), "utf8");
const videoSource = html.match(/function getYoutubeVideoId\\(raw\\)\\{[\\s\\S]*?\\n\\}/)?.[0];
const channelSource = html.match(/function validateChannelUrl\\(raw\\)\\{[\\s\\S]*?\\n\\}/)?.[0];
assert.ok(videoSource, "video URL parser must exist");
assert.ok(channelSource, "channel URL parser must exist");
const parseVideo = new Function("raw", videoSource + "; return getYoutubeVideoId(raw);");
const parseChannel = new Function("raw", channelSource + "; return validateChannelUrl(raw);");

test("accepts canonical YouTube video URL forms", () => {
  for (const url of [
    "https://youtu.be/abcdefghijk",
    "https://www.youtube.com/watch?v=abcdefghijk",
    "https://m.youtube.com/shorts/abcdefghijk",
    "https://youtube.com/embed/abcdefghijk",
    "https://www.youtube.com/live/abcdefghijk"
  ]) assert.equal(parseVideo(url), "abcdefghijk", url);
});

test("rejects extra path segments and malformed video IDs", () => {
  for (const url of [
    "https://youtu.be/abcdefghijk/extra",
    "https://youtu.be/abcdefghijk/",
    "https://youtube.com/shorts/abcdefghijk/extra",
    "https://youtube.com/embed/abcdefghijk/extra",
    "https://youtube.com/live/abcdefghijk/extra",
    "https://youtube.com/watch?v=short",
    "http://youtube.com/watch?v=abcdefghijk",
    "https://youtube.com.evil.example/watch?v=abcdefghijk"
  ]) assert.throws(() => parseVideo(url), undefined, url);
});

test("accepts supported exact channel URL forms", () => {
  for (const url of [
    "https://www.youtube.com/@newsroom",
    "https://youtube.com/channel/UC1234567890123456789012",
    "https://m.youtube.com/user/example_user"
  ]) assert.equal(parseChannel(url), true, url);
});

test("rejects unsupported or extended channel paths", () => {
  for (const url of [
    "https://youtube.com/@newsroom/videos",
    "https://youtube.com/channel/UC1234567890123456789012/featured",
    "https://youtube.com.evil.example/@newsroom",
    "http://youtube.com/@newsroom",
    "https://youtu.be/abcdefghijk"
  ]) assert.equal(parseChannel(url), false, url);
});
