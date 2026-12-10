"use strict";
const {test}=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const path=require("node:path");

const app=fs.readFileSync(path.join(__dirname,"../public/app.js"),"utf8");
const html=fs.readFileSync(path.join(__dirname,"../public/index.html"),"utf8");

test("QR image decoder uses browser-local APIs without network upload primitives",()=>{
 const start=app.indexOf('// QR image decoding uses the browser\'s native API');
 const end=app.indexOf('// QR Shield reviews pasted payload text locally',start);
 assert.ok(start>=0 && end>start,"QR image decoder handler must exist");
 const handler=app.slice(start,end);
 for(const forbidden of [/\bfetch\s*\(/,/XMLHttpRequest/,/FormData/,/sendBeacon/,/\.src\s*=/]) {
  assert.equal(forbidden.test(handler),false,"QR image decoder must not use network or upload APIs");
 }
 assert.match(handler,/createImageBitmap/);
 assert.match(handler,/BarcodeDetector/);
 assert.match(handler,/10 \* 1024 \* 1024/);
 assert.match(handler,/value\.length > 4096/);
 assert.match(handler,/value\.length <= 4096/);
 assert.match(handler,/new Set\(/);
});

test("QR image decoder deduplicates and individually selects multiple QR payloads",()=>{
 const start=app.indexOf("// QR image decoding uses the browser's native API");
 const end=app.indexOf("// QR Shield reviews pasted payload text locally",start);
 const handler=app.slice(start,end);
 assert.match(handler,/new Set\(/);
 assert.match(handler,/slice\(0, 20\)/);
 assert.match(handler,/qrShieldDetectedCode/);
 assert.match(handler,/Choose each detected code/);
 assert.match(html,/id="qrShieldDetectedCode"/);
});

test("QR image decoder clears stale selections before processing a new image",()=>{
 const start=app.indexOf("$(\"qrShieldScanImage\").addEventListener");
 const end=app.indexOf("// QR Shield reviews pasted payload text locally",start);
 const handler=app.slice(start,end);
 const reset=handler.indexOf("decodedQrPayloads = []");
 const validation=handler.indexOf("if (!file)");
 assert.ok(reset>=0 && reset<validation,"old payloads must be cleared before file validation");
 assert.match(handler,/detectedQrSelector\.replaceChildren\(\)/);
 assert.match(handler,/detectedQrSelector\.hidden = true/);
});

test("QR Shield module loads before app initialization",()=>{
 const qr=html.indexOf('<script defer src="qr-shield.js"></script>');
 const appScript=html.indexOf('<script defer src="app.js"></script>');
 assert.ok(qr>=0 && appScript>qr);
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
