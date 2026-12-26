"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const html = fs.readFileSync(path.join(__dirname, "../mobile/www/index.html"), "utf8");
const start = html.indexOf("function readJpegExif(buffer)");
const end = html.indexOf("let selectedMediaFile=null,autoReportAfterMediaAnalysis=false;", start);
assert.ok(start >= 0 && end > start, "JPEG EXIF parser must exist");
const readJpegExif = new Function(html.slice(start, end) + "; return readJpegExif;")();

function syntheticJpegWithExif() {
  const tiff = new Uint8Array(114);
  const view = new DataView(tiff.buffer);
  const putAscii = (value, offset) => {
    for (let i = 0; i < value.length; i++) tiff[offset + i] = value.charCodeAt(i);
  };

  tiff.set([0x49, 0x49]);
  view.setUint16(2, 42, true);
  view.setUint32(4, 8, true);
  view.setUint16(8, 2, true);

  // IFD0: camera make and pointer to the EXIF subdirectory.
  view.setUint16(10, 0x010f, true);
  view.setUint16(12, 2, true);
  view.setUint32(14, 6, true);
  view.setUint32(18, 68, true);
  view.setUint16(22, 0x8769, true);
  view.setUint16(24, 4, true);
  view.setUint32(26, 1, true);
  view.setUint32(30, 38, true);

  // EXIF subdirectory: original and digitized timestamps.
  view.setUint16(38, 2, true);
  view.setUint16(40, 0x9003, true);
  view.setUint16(42, 2, true);
  view.setUint32(44, 20, true);
  view.setUint32(48, 74, true);
  view.setUint16(52, 0x9004, true);
  view.setUint16(54, 2, true);
  view.setUint32(56, 20, true);
  view.setUint32(60, 94, true);

  putAscii("Canon\0", 68);
  putAscii("2018:08:31 01:13:52\0", 74);
  putAscii("2018:08:31 01:13:52\0", 94);

  const payload = new Uint8Array(6 + tiff.length);
  payload.set([0x45, 0x78, 0x69, 0x66, 0, 0]);
  payload.set(tiff, 6);
  const jpeg = new Uint8Array(8 + payload.length);
  const jpegView = new DataView(jpeg.buffer);
  jpeg.set([0xff, 0xd8, 0xff, 0xe1], 0);
  jpegView.setUint16(4, payload.length + 2, false);
  jpeg.set(payload, 6);
  jpeg.set([0xff, 0xd9], 6 + payload.length);
  return jpeg.buffer;
}

test("EXIF parser reads IFD0 camera make and EXIF subdirectory dates", () => {
  assert.deepEqual(readJpegExif(syntheticJpegWithExif()), [
    "Camera make: Canon",
    "Date/time original: 2018:08:31 01:13:52",
    "Date/time digitized: 2018:08:31 01:13:52"
  ]);
});

test("EXIF parser rejects non-JPEG input clearly", () => {
  assert.deepEqual(readJpegExif(Uint8Array.from([0x89, 0x50, 0x4e, 0x47]).buffer), [
    "Not a readable JPEG file."
  ]);
});

test("EXIF parser reports truncated JPEG metadata segments", () => {
  assert.deepEqual(readJpegExif(Uint8Array.from([0xff, 0xd8, 0xff, 0xe1, 0x00, 0x20]).buffer), [
    "JPEG metadata segment is truncated."
  ]);
});

test("EXIF parser reports a JPEG without a readable EXIF segment", () => {
  assert.deepEqual(readJpegExif(Uint8Array.from([0xff, 0xd8, 0xff, 0xd9]).buffer), [
    "No readable JPEG EXIF segment found."
  ]);
});
