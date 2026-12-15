"use strict";
const {test}=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const path=require("node:path");
const root=path.join(__dirname,"..");
const app=fs.readFileSync(path.join(root,"public/app.js"),"utf8");
const qr=fs.readFileSync(path.join(root,"public/qr-image.js"),"utf8");

test("local media file size is checked before object URL creation",()=>{
 const limit=app.indexOf("if (file.size > 500 * 1024 * 1024)");
 const objectUrl=app.indexOf("URL.createObjectURL(file)",limit);
 assert.ok(limit>=0,"500 MiB file-size guard must exist");
 assert.ok(objectUrl>limit,"size guard must precede object URL creation");
});

test("video frame extraction bounds canvas size and each seek operation",()=>{
 assert.match(app,/const maxDimension = 480/);
 assert.match(app,/setTimeout\([\s\S]{0,300}10000\s*\)/);
 assert.match(app,/for \(let i = 1; i <= 5; i\+\+\)/);
});

test("local media processing does not package files or frames into upload APIs",()=>{
 assert.doesNotMatch(app,/new FormData\s*\(/);
 assert.doesNotMatch(app,/fetch\s*\([^)]*,\s*\{[\s\S]{0,300}body\s*:\s*(?:file|selectedImageFile|extractedFrames)/);
});

test("QR decoder enforces its own byte, pixel, payload, and result-count limits",()=>{
 assert.match(qr,/MAX_IMAGE_BYTES = 10 \* 1024 \* 1024/);
 assert.match(qr,/MAX_IMAGE_PIXELS = 40000000/);
 assert.match(qr,/MAX_PAYLOAD_LENGTH = 4096/);
 assert.match(qr,/MAX_CODES = 20/);
});
