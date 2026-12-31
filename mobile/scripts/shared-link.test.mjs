import test from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";

const require=createRequire(import.meta.url);
const {extractSharedUrl,classifySharedUrl,inspectPublisherUrl}=require("../www/shared-link.js");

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

test("extracts a Facebook account-path clue without claiming verified publisher identity",()=>{
 const clue=inspectPublisherUrl("https://www.facebook.com/example.page/videos/12345/");
 assert.equal(clue.platform,"Facebook");
 assert.equal(clue.identifier,"example.page");
 assert.equal(clue.identifierType,"account-path-identifier");
 assert.equal(clue.status,"UNVERIFIED");
 assert.match(clue.meaning,/not a verified display name/);
});

test("does not mistake Facebook route names or profile numeric IDs for publisher names",()=>{
 assert.equal(inspectPublisherUrl("https://www.facebook.com/reel/12345/").identifier,null);
 assert.equal(inspectPublisherUrl("https://www.facebook.com/profile.php?id=123456").identifier,null);
});

test("WhatsApp public channel IDs may be shown but sender phone numbers and invite tokens are never extracted",()=>{
 const channel=inspectPublisherUrl("https://whatsapp.com/channel/AbCdEf123");
 assert.equal(channel.platform,"WhatsApp");
 assert.equal(channel.identifier,"AbCdEf123");
 assert.equal(channel.status,"UNVERIFIED");
 const chat=inspectPublisherUrl("https://wa.me/966500000000");
 assert.equal(chat.identifier,null);
 assert.match(chat.meaning,/phone numbers.*deliberately not extracted/);
 const invite=inspectPublisherUrl("https://chat.whatsapp.com/secretInviteToken");
 assert.equal(invite.identifier,null);
});

test("publisher URL clue parser rejects non-HTTPS URLs and credential-bearing URLs",()=>{
 assert.equal(inspectPublisherUrl("http://facebook.com/example"),null);
 assert.equal(inspectPublisherUrl("https://user:pass@facebook.com/example"),null);
});

test("extracts a public publisher URL clue from QR text containing surrounding words",()=>{
 const clue=inspectPublisherUrl("Forwarded clip: https://www.facebook.com/example.page/videos/12345/ please review");
 assert.equal(clue.platform,"Facebook");
 assert.equal(clue.identifier,"example.page");
});

test("does not infer publisher identity from Facebook short-video redirect URLs",()=>{
 const clue=inspectPublisherUrl("https://fb.watch/AbCdEf123/");
 assert.equal(clue.platform,"Facebook");
 assert.equal(clue.identifier,null);
 assert.equal(clue.status,"UNVERIFIED");
});

test("accepts WhatsApp public channel URLs with www host form",()=>{
 const clue=inspectPublisherUrl("https://www.whatsapp.com/channel/AbCdEf123");
 assert.equal(clue.platform,"WhatsApp");
 assert.equal(clue.identifier,"AbCdEf123");
});
