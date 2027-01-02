"use strict";
const assert = require("node:assert/strict");
const fs = require("node:fs");

const html = fs.readFileSync("mobile/www/index.html", "utf8") + "\n" + fs.readFileSync("mobile/www/app.js", "utf8");
const match = html.match(/function readJpegExif\(buffer\)\{[\s\S]*?\n\}\nasync function waitForVideoEvent/);
assert.ok(match, "EXIF parser function must exist");
const parserSource = match[0].replace(/\nasync function waitForVideoEvent$/, "");
const readJpegExif = new Function(parserSource + "; return readJpegExif;")();

function makeJpegWithExif() {
  const bytes = new Uint8Array(146);
  const view = new DataView(bytes.buffer);
  bytes.set([0xff, 0xd8, 0xff, 0xe1]);
  view.setUint16(4, 140, false);
  bytes.set([0x45,0x78,0x69,0x66,0x00,0x00], 6);
  const t = 12;
  bytes.set([0x49,0x49], t);
  view.setUint16(t + 2, 42, true);
  view.setUint32(t + 4, 8, true);
  const ifd0 = t + 8;
  view.setUint16(ifd0, 3, true);
  function entry(at, tag, type, count, value) {
    view.setUint16(at, tag, true);
    view.setUint16(at + 2, type, true);
    view.setUint32(at + 4, count, true);
    view.setUint32(at + 8, value, true);
  }
  entry(ifd0 + 2, 0x010f, 2, 6, 100);
  entry(ifd0 + 14, 0x0110, 2, 7, 106);
  entry(ifd0 + 26, 0x8769, 4, 1, 50);
  const exifIfd = t + 50;
  view.setUint16(exifIfd, 1, true);
  entry(exifIfd + 2, 0x9003, 2, 20, 114);
  function ascii(offset, value) {
    for (let i = 0; i < value.length; i++) bytes[offset + i] = value.charCodeAt(i);
  }
  ascii(t + 100, "Canon\0");
  ascii(t + 106, "EOS 5D\0");
  ascii(t + 114, "2025:06:15 10:30:00\0");
  return bytes.buffer;
}

const result = readJpegExif(makeJpegWithExif());
assert.ok(result.includes("Camera make: Canon"), "camera make should be read from IFD0");
assert.ok(result.includes("Camera model: EOS 5D"), "camera model should be read from IFD0");
assert.ok(result.includes("Date/time original: 2025:06:15 10:30:00"), "DateTimeOriginal should be read from the EXIF sub-IFD");
assert.match(readJpegExif(new ArrayBuffer(8))[0], /JPEG/);
console.log("EXIF parser tests passed: camera make, model, DateTimeOriginal sub-IFD, and invalid JPEG handling.");
