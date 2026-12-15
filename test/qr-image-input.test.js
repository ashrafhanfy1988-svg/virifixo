"use strict";
const {test}=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const path=require("node:path");
const root=path.join(__dirname,"..");

test("QR image picker advertises only the formats accepted by the local decoder",()=>{
 const html=fs.readFileSync(path.join(root,"public/index.html"),"utf8");
 const decoder=fs.readFileSync(path.join(root,"public/qr-image.js"),"utf8");
 const match=html.match(/<input id="qrShieldImage" type="file" accept="([^"]+)"/);
 assert.ok(match,"QR image picker must exist");
 assert.equal(match[1],"image/jpeg,image/png,image/webp");
 for(const type of ["image/jpeg","image/png","image/webp"]) assert.ok(decoder.includes('"'+type+'"'),type);
 assert.equal(match[1].includes("image/*"),false);
});

test("QR image UI does not advertise unsupported formats as accepted input",()=>{
 const html=fs.readFileSync(path.join(root,"public/index.html"),"utf8");
 assert.match(html,/Supported image formats: JPEG, PNG, and WebP/);
 assert.doesNotMatch(html,/QR image file[\s\S]{0,160}accept="image\/\*"/);
});


test("QR Shield analysis modules do not fetch destinations or navigate automatically",()=>{
 const qr = fs.readFileSync(path.join(root,"public/qr-shield.js"),"utf8");
 const image = fs.readFileSync(path.join(root,"public/qr-image.js"),"utf8");
 for (const [name,source] of [["QR payload analyzer",qr],["QR image decoder",image]]) {
  assert.doesNotMatch(source,/\\bfetch\\s*\\(/,name+" must not fetch network resources");
  assert.doesNotMatch(source,/window\\.open\\s*\\(/,name+" must not open windows");
  assert.doesNotMatch(source,/location\\.(?:assign|replace)\\s*\\(/,name+" must not navigate");
 }
});
