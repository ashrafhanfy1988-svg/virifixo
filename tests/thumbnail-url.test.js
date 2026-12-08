"use strict";
const {test}=require("node:test");
const assert=require("node:assert/strict");
const {isTrustedYoutubeThumbnailUrl}=require("../public/thumbnail-url.js");

test("accepts HTTPS thumbnails from exact YouTube image hosts",()=>{
  for(const url of [
    "https://i.ytimg.com/vi/dQw4w9WgXcQ/hqdefault.jpg",
    "https://i.ytimg.com/vi/dQw4w9WgXcQ/hqdefault.jpg?sqp=abc&rs=AOn4CL",
    "https://yt3.ggpht.com/example=s88-c-k-c0x00ffffff-no-rj",
    "https://yt3.googleusercontent.com/example=s88-c-k-c0x00ffffff-no-rj"
  ]) assert.equal(isTrustedYoutubeThumbnailUrl(url),true,url);
});

test("rejects unsafe schemes, untrusted hosts, and URL authority tricks",()=>{
  for(const url of [
    "http://i.ytimg.com/vi/example/hqdefault.jpg","data:image/png;base64,AAAA",
    "javascript:alert(1)","https://evil.example/image.jpg",
    "https://i.ytimg.com.evil.example/image.jpg","https://evil-i.ytimg.com/image.jpg",
    "https://user@i.ytimg.com/image.jpg","https://i.ytimg.com:8443/image.jpg",
    "https://i.ytimg.com/image.jpg#fragment","//i.ytimg.com/image.jpg","",null,42
  ]) assert.equal(isTrustedYoutubeThumbnailUrl(url),false,String(url));
});

test("report rendering keeps API text inert and guards thumbnail assignment",async()=>{
  const fs=require("node:fs/promises");
  const html=await fs.readFile(require("node:path").join(__dirname,"../public/index.html"),"utf8");
  assert.match(html,/window\.VIRIFIXO\.isTrustedYoutubeThumbnailUrl\(thumbnailUrl\)/);
  assert.match(html,/span\.textContent = displayValue\(value\)/);
  assert.match(html,/strong\.textContent = key \+ ": "/);
  assert.match(html,/image\.src = thumbnailUrl/);
  assert.doesNotMatch(html,/\$\("report"\)\.innerHTML\s*=/);
});

test("local file changes clear prior state before validating a replacement",async()=>{
  const fs=require("node:fs/promises");
  const path=require("node:path");
  const html=await fs.readFile(path.join(__dirname,"../public/index.html"),"utf8");
  assert.match(html,/function clearSelectedFileState\(\)/);
  assert.match(html,/URL\.revokeObjectURL\(currentFileURL\)/);
  assert.match(html,/selectedImageFile = null/);
  assert.match(html,/imageExifData = null/);
  assert.match(html,/video\.removeAttribute\("src"\)/);
  assert.match(html,/const file = event\.target\.files\[0\];\s*clearSelectedFileState\(\);\s*if \(!file\)/);
  assert.match(html,/let fileSelectionGeneration = 0/);
  assert.match(html,/selectionGeneration !== fileSelectionGeneration \|\| selectedImageFile !== analyzedFile/);
  assert.match(html,/if \(selectionGeneration !== fileSelectionGeneration\) throw new Error/);
  assert.match(html,/\$\("captureFrames"\)\.disabled = !isVideo/);
});
