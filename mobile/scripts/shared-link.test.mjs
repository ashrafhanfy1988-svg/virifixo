import test from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";

const require=createRequire(import.meta.url);
const {extractSharedUrl,classifySharedUrl}=require("../www/shared-link.js");

test("extracts the first shared web URL from plain text, tabs and new lines",()=>{
 assert.equal(extractSharedUrl("Watch this:\t\nhttps://www.youtube.com/watch?v=abc123.\nThanks"),"https://www.youtube.com/watch?v=abc123");
 assert.equal(extractSharedUrl("See https://instagram.com/reel/abc123/ )"),"https://instagram.com/reel/abc123/");
 assert.equal(extractSharedUrl("No link in this message"),null);
});

test("routes YouTube video, Shorts and youtu.be links to the video checker",()=>{
 for(const url of ["https://www.youtube.com/watch?v=abc","https://youtube.com/shorts/abc","https://youtu.be/abc","https://music.youtube.com/watch?v=abc"]){
  assert.deepEqual(classifySharedUrl(url),{kind:"youtube",url,youtubeType:"video"});
 }
});

test("routes YouTube handle and legacy channel URLs to the channel checker",()=>{
 for(const url of ["https://www.youtube.com/@creator","https://youtube.com/channel/UC123","https://youtube.com/user/creator","https://youtube.com/c/creator"]){
  assert.deepEqual(classifySharedUrl(url),{kind:"youtube",url,youtubeType:"channel"});
 }
});

test("routes Reels and other social links to SafeLink without opening them",()=>{
 for(const url of ["https://www.instagram.com/reel/abc/","https://www.tiktok.com/@creator/video/123","https://www.facebook.com/reel/123"]){
  assert.deepEqual(classifySharedUrl(url),{kind:"safelink",url,youtubeType:null});
 }
});

test("malformed shared web URLs remain in the SafeLink review path",()=>{
 const url="http://[invalid";
 assert.deepEqual(classifySharedUrl(url),{kind:"safelink",url,youtubeType:null});
});
