import fs from "node:fs";
import test from "node:test";
import assert from "node:assert/strict";

const html = fs.readFileSync(new URL("../www/index.html", import.meta.url), "utf8") + "\n" + fs.readFileSync(new URL("../www/app.js", import.meta.url), "utf8");
const videoSource = "function getYoutubeVideoId(raw){" + html.split("function getYoutubeVideoId(raw){")[1].split("\nfunction validateChannelUrl(raw){")[0];
const channelSource = "function validateChannelUrl(raw){" + html.split("function validateChannelUrl(raw){")[1].split("\nfunction renderYoutubeResult(data){")[0];
assert.ok(videoSource.includes("return id;"), "video parser must return the validated ID");
assert.ok(channelSource.includes("return /^"), "channel parser must return its exact path match");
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

test("rejects credentials, custom ports, and non-YouTube hosts", () => {
  for (const url of [
    "https://user:pass@youtube.com/watch?v=abcdefghijk",
    "https://youtube.com:8443/watch?v=abcdefghijk",
    "https://notyoutube.com/watch?v=abcdefghijk",
    "https://youtube.com@evil.example/watch?v=abcdefghijk",
    "https://m.youtube.com.evil.example/watch?v=abcdefghijk"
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
    "https://youtube.com/channel/UC1234567890123456789012/featured"
  ]) assert.equal(parseChannel(url), false, url);
  for (const url of [
    "https://youtube.com.evil.example/@newsroom",
    "http://youtube.com/@newsroom",
    "https://youtu.be/abcdefghijk",
    "https://user:pass@youtube.com/@newsroom",
    "https://youtube.com:8443/@newsroom"
  ]) assert.throws(() => parseChannel(url), undefined, url);
});
