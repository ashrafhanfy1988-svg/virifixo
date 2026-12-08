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
