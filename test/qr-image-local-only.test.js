"use strict";
const {test}=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const path=require("node:path");

const app=fs.readFileSync(path.join(__dirname,"../public/app.js"),"utf8");
const html=fs.readFileSync(path.join(__dirname,"../public/index.html"),"utf8");
const decoder=fs.readFileSync(path.join(__dirname,"../public/qr-image.js"),"utf8");

test("QR image decoder uses browser-local APIs without network upload primitives",()=>{
 assert.match(app,/VIRIFIXOQrImage/);
 for(const forbidden of [/\bfetch\s*\(/,/XMLHttpRequest/,/FormData/,/sendBeacon/,/WebSocket/]) {
  assert.equal(forbidden.test(decoder),false,"QR image helper must not use network or upload APIs");
 }
 assert.match(decoder,/createImageBitmap/);
 assert.match(decoder,/BarcodeDetector/);
 assert.match(decoder,/MAX_IMAGE_BYTES = 10 \* 1024 \* 1024/);
 assert.match(decoder,/MAX_PAYLOAD_LENGTH = 4096/);
 assert.match(decoder,/new Set\(/);
 assert.match(decoder,/bitmap\.close\(\)/);
});

test("QR image decoder deduplicates and individually selects multiple QR payloads",()=>{
 assert.match(decoder,/new Set\(/);
 assert.match(decoder,/slice\(0, MAX_CODES\)/);
 assert.match(app,/qrShieldDetectedCode/);
 assert.match(app,/Choose each detected code/);
 assert.match(html,/id="qrShieldDetectedCode"/);
});

test("QR image decoder clears stale selections before processing a new image",()=>{
 const start=app.indexOf('qrImageInput.addEventListener("change"');
 const end=app.indexOf("// QR Shield reviews pasted payload text locally",start);
 const handler=app.slice(start,end);
 assert.ok(start>=0 && end>start);
 assert.match(handler,/decodedQrPayloads = \[\]/);
 assert.match(handler,/detectedQrSelector\.replaceChildren\(\)/);
 assert.match(handler,/detectedQrSelector\.hidden = true/);
 assert.match(handler,/qrImageScanToken\+\+/);
});

test("QR Shield module loads before app initialization",()=>{
 const qr=html.indexOf('<script defer src="qr-shield.js"></script>');
 const image=html.indexOf('<script defer src="qr-image.js"></script>');
 const appScript=html.indexOf('<script defer src="app.js"></script>');
 assert.ok(qr>=0 && image>qr && appScript>image);
});

test("QR image UI clearly identifies local processing and browser support",()=>{
 assert.match(html,/qrShieldImage/);
 assert.match(html,/locally|محلياً/);
 assert.match(html,/Barcode Detection API/);
});

test("pasted QR payload analysis is local and never transmits the decoded payload",()=>{
 const start=app.indexOf("// QR Shield reviews pasted payload text locally");
 const end=app.indexOf("// فحص روابط YouTube",start);
 assert.ok(start>=0 && end>start,"local pasted-payload handler must exist");
 const handler=app.slice(start,end);
 assert.match(handler,/window\.VIRIFIXOQrShield\?\.analyzePayload\(payload\)/);
 assert.doesNotMatch(handler,/\bfetch\s*\(|XMLHttpRequest|FormData|sendBeacon|WebSocket/);
 assert.match(handler,/No data was sent/);
});
