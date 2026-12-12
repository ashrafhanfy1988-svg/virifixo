"use strict";
const {test}=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs/promises");
const path=require("node:path");

test("local image and video analysis stays browser-local and never uploads selected file bytes",async()=>{
 const app=await fs.readFile(path.join(process.cwd(),"public","app.js"),"utf8");

 // The only application network request is the explicit YouTube metadata lookup.
 const fetchCalls=[...app.matchAll(/\bfetch\s*\(/g)];
 assert.equal(fetchCalls.length,1,"the frontend must not add background or file-upload fetch calls");
 const verificationRequest=app.slice(fetchCalls[0].index,app.indexOf("\n    let data;",fetchCalls[0].index));
 assert.match(verificationRequest,/body:\s*JSON\.stringify\(\s*\{\s*type:\s*channel\s*\?\s*"channel"\s*:\s*"video",\s*url:\s*target/s);
 assert.doesNotMatch(verificationRequest,/file|FormData|multipart/i,"the YouTube request must not contain selected media");

 // Reject common browser upload/network primitives from the frontend entirely.
 for(const primitive of ["XMLHttpRequest","sendBeacon","WebSocket","FormData","navigator.sendBeacon"]){
  assert.equal(app.includes(primitive),false,"unexpected network/upload primitive: "+primitive);
 }

 // Approved YouTube integration handoff only prefills a supported video URL.
 // It must not trigger verification automatically or bypass explicit consent.
 assert.ok(app.includes('new URLSearchParams(window.location.search).get("video")'));
 assert.ok(app.includes("initializeYoutubeVideoHandoff();"));
 const handoffStart=app.indexOf("function initializeYoutubeVideoHandoff");
 const handoffEnd=app.indexOf("initializeYoutubeVideoHandoff();",handoffStart);
 const handoff=app.slice(handoffStart,handoffEnd);
 assert.match(handoff,/\$\("video"\)\.value\s*=\s*url\.href/);
 assert.match(handoff,/youtube\.com|youtu\.be/);
 assert.doesNotMatch(handoff,/fetch\s*\(|\$\("verify"\)\.click/);

 // Verify that local media is previewed with object URLs and read directly by browser APIs.
 const fileHandlerStart=app.indexOf('$("file").addEventListener("change"');
 const exifHandlerStart=app.indexOf("async function analyzeExif",fileHandlerStart);
 assert.ok(fileHandlerStart>=0 && exifHandlerStart>fileHandlerStart,"local file-selection handler must remain identifiable");
 const fileHandler=app.slice(fileHandlerStart,exifHandlerStart);
 assert.match(app,/const SUPPORTED_IMAGE_TYPES = new Set\(\["image\/jpeg", "image\/png", "image\/webp"\]\)/);
 assert.match(fileHandler,/SUPPORTED_IMAGE_TYPES\.has\(String\(file\.type \|\| ""\)\.toLowerCase\(\)\)/);
 assert.doesNotMatch(fileHandler,/file\.type\.startsWith\("image\/"\)/,"generic image MIME acceptance must not enable SVG or other unreviewed formats");
 assert.match(fileHandler,/URL\.createObjectURL\(file\)/);
 assert.match(fileHandler,/URL\.revokeObjectURL\(currentFileURL\)/);
 assert.match(fileHandler,/video\.src\s*=\s*fileURL/);
 assert.match(fileHandler,/\$\("imagePreview"\)\.src\s*=\s*fileURL/);

 const exifStart=app.indexOf("async function analyzeExif");
 const exifEnd=app.indexOf("// إنشاء تقرير مستقل",exifStart);
 assert.ok(exifStart>=0 && exifEnd>exifStart,"local EXIF analyzer must remain identifiable");
 const exifHandler=app.slice(exifStart,exifEnd);
 assert.match(exifHandler,/ExifReader\.load\(file,/);
 assert.doesNotMatch(exifHandler,/fetch\s*\(|XMLHttpRequest|sendBeacon|FormData/);
});
