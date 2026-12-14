"use strict";
const {test}=require("node:test");
const assert=require("node:assert/strict");
const {getSafeExpiryDelay,MAX_TIMEOUT_MS}=require("../public/report-expiry.js");

test("report expiry delay never exceeds the browser timeout limit",()=>{
  const thirtyDays=30*24*60*60*1000;
  assert.ok(thirtyDays>MAX_TIMEOUT_MS);
  assert.equal(getSafeExpiryDelay(thirtyDays),MAX_TIMEOUT_MS);
  assert.equal(getSafeExpiryDelay(thirtyDays-MAX_TIMEOUT_MS),thirtyDays-MAX_TIMEOUT_MS);
});

test("report expiry delay safely handles boundary and invalid values",()=>{
  assert.equal(getSafeExpiryDelay(1.2),2);
  assert.equal(getSafeExpiryDelay(0),0);
  assert.equal(getSafeExpiryDelay(-10),0);
  assert.equal(getSafeExpiryDelay(Number.NaN),0);
  assert.equal(getSafeExpiryDelay(Infinity),0);
  assert.equal(getSafeExpiryDelay("300"),0);
});
