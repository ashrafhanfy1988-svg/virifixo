"use strict";
const {test}=require("node:test"),assert=require("node:assert/strict");
const {analyzePayload}=require("../mobile/www/qr-shield.js");
test("QR Shield flags non-web action schemes without executing them",()=>{
 const r=analyzePayload("javascript:alert(1)");
 assert.equal(r.ok,true);assert.equal(r.verdict,"BLOCK");
});
test("QR Shield treats Wi-Fi and contact payloads as sensitive without echoing secrets",()=>{
 const wifi=analyzePayload("WIFI:T:WPA;S:HomeNet;P:do-not-print-this;;");
 assert.equal(wifi.sensitive,true);assert.equal(JSON.stringify(wifi).includes("do-not-print-this"),false);
 const contact=analyzePayload("BEGIN:VCARD\nFN:Test Person\nEND:VCARD");
 assert.equal(contact.sensitive,true);
});
test("QR Shield identifies suspicious brand lookalikes and nested redirect hints",()=>{
 const brand=analyzePayload("https://paypal-login.attacker.example");
 assert.equal(brand.verdict,"HIGH_RISK");
 const redirect=analyzePayload("https://example.com/?url=https%3A%2F%2Fattacker.example");
 assert.equal(redirect.verdict,"HIGH_RISK");
});
test("QR Shield never contacts or launches decoded destinations",()=>{
 const r=analyzePayload("https://example.org/");
 assert.equal(r.ok,true);assert.equal(r.type,"WEB_URL");
 assert.match(r.indicators.join(" "),/reputation and destination content have not been checked/i);
});
