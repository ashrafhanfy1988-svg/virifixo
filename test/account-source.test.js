"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const { capture } = require("../mobile/www/account-source.js");

test("accepts public Facebook and WhatsApp URLs", () => {
  assert.equal(capture({platform:"Facebook",url:"https://www.facebook.com/example"}).ok, true);
  assert.equal(capture({platform:"WhatsApp",url:"https://wa.me/123456789"}).ok, true);
  assert.equal(capture({platform:"WhatsApp",url:"https://chat.whatsapp.com/abc"}).ok, true);
});

test("rejects non-HTTPS, lookalike and unrelated domains", () => {
  for (const url of ["http://facebook.com/page","https://facebook.com.attacker.example/x","https://example.com/","javascript:alert(1)"]) {
    assert.equal(capture({platform:"Facebook",url}).ok, false, url);
  }
});

test("rejects URL credentials and explicit ports", () => {
  assert.equal(capture({platform:"Facebook",url:"https://user:pass@facebook.com/page"}).ok, false);
  assert.equal(capture({platform:"Facebook",url:"https://facebook.com:8443/page"}).ok, false);
});

test("removes query strings and fragments to avoid leaking invitation or tracking tokens", () => {
  const result = capture({platform:"WhatsApp",url:"https://chat.whatsapp.com/invite?token=secret#invite"});
  assert.equal(result.ok, true);
  assert.equal(result.record.url, "https://chat.whatsapp.com/invite");
  assert.equal(result.record.queryOrFragmentRemoved, true);
  assert.equal(JSON.stringify(result).includes("secret"), false);
});

test("labels source as user-provided and does not claim identity verification", () => {
  const result = capture({platform:"Facebook",url:"https://facebook.com/page",displayName:"Public Page",description:"Public post context",observedAt:"2026-12-20T00:00:00.000Z"});
  assert.equal(result.record.collectionMethod, "PROVIDED_BY_USER");
  assert.equal(result.record.identityStatus, "NOT_VERIFIED");
  assert.equal(result.record.privateDataStatus, "NOT_ACCESSED");
  assert.equal(result.record.displayName, "Public Page");
});

test("rejects unknown platforms and bounds user-supplied notes", () => {
  assert.equal(capture({platform:"Instagram",url:"https://instagram.com/a"}).ok, false);
  const result = capture({platform:"Facebook",url:"https://facebook.com/page",displayName:"x".repeat(500),description:"y".repeat(900)});
  assert.equal(result.record.displayName.length, 120);
  assert.equal(result.record.description.length, 500);
});
