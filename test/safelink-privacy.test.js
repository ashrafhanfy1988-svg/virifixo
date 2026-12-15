"use strict";
const {test}=require("node:test");
const assert=require("node:assert/strict");
const {redactSensitiveUrl}=require("../public/safelink-privacy.js");

test("SafeLink privacy helper redacts query secrets before transmission",()=>{
 const result=redactSensitiveUrl("https://example.org/path?access_token=query-secret&campaign=spring");
 assert.equal(result.ok,true);
 assert.equal(result.redacted,true);
 assert.equal(result.url.includes("query-secret"),false);
 assert.ok(result.url.includes("campaign=spring"));
});

test("SafeLink privacy helper redacts fragment secrets before transmission",()=>{
 for(const input of [
  "https://example.org/callback#access_token=fragment-secret",
  "https://example.org/callback#/done?refresh_token=route-secret",
  "https://example.org/callback#state=ok&client_secret=client-secret"
 ]){
  const result=redactSensitiveUrl(input);
  assert.equal(result.ok,true,input);
  assert.equal(result.redacted,true,input);
  for(const secret of ["fragment-secret","route-secret","client-secret"]) assert.equal(result.url.includes(secret),false,input);
 }
});

test("SafeLink privacy helper rejects malformed input without returning it",()=>{
 assert.deepEqual(redactSensitiveUrl("not a url"),{ok:false,url:null,redacted:false});
});

test("SafeLink privacy helper rejects embedded URL username and password",()=>{
 for(const input of [
  "https://alice:password-secret@example.org/path",
  "https://alice@example.org/path",
  "https://:password-secret@example.org/path"
 ]){
  assert.deepEqual(redactSensitiveUrl(input),{ok:false,url:null,redacted:false},input);
 }
});
