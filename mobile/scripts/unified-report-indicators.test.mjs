import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";

const app=fs.readFileSync(new URL("../www/app.js",import.meta.url),"utf8");
const start=app.indexOf("function buildReportIndicators(data){");
const end=app.indexOf("\n}\nasync function sha256File",start)+2;
assert.ok(start>=0&&end>start,"indicator builder must exist");
const build=new Function(app.slice(start,end)+"; return buildReportIndicators;")();

function states(data){return Object.fromEntries(build(data).map(item=>[item.key,item.status]));}

test("no check produces three explicit not-checked / unidentified states",()=>{
 assert.deepEqual(states({}),{safety:"NOT_CHECKED",authenticity:"NOT_CHECKED",source:"NOT_IDENTIFIED"});
});

test("local image and video never imply safety, authenticity, or a verified source",()=>{
 for(const media of [["Result: Local image review completed.","Malware scan: NOT PERFORMED.","Authenticity: NOT ESTABLISHED."],["Result: Local video preview completed.","Malware scan: NOT PERFORMED.","Authenticity: NOT ESTABLISHED."]]){
  assert.deepEqual(states({media}),{safety:"NOT_CHECKED",authenticity:"NOT_ESTABLISHED",source:"NOT_IDENTIFIED"});
 }
});

test("successful YouTube metadata is not treated as safety or authenticity verification",()=>{
 assert.deepEqual(states({youtube:{type:"video",source:"YouTube Data API v3"}}),{safety:"NOT_CHECKED",authenticity:"NOT_ESTABLISHED",source:"YOUTUBE_METADATA"});
});

test("failed YouTube request produces no source or safety clearance",()=>{
 assert.deepEqual(states({youtubeError:{message:"API key missing"}}),{safety:"NOT_CHECKED",authenticity:"NOT_ESTABLISHED",source:"NOT_RETRIEVED"});
});

test("SafeLink no-obvious-flags remains limited and never becomes a safe verdict",()=>{
 assert.deepEqual(states({safeLink:["Verdict: NO_OBVIOUS_FLAGS","Host: example.com"]}),{safety:"NO_OBVIOUS_FLAGS",authenticity:"NOT_CHECKED",source:"URL_HOST_ONLY"});
});

test("rejected or incomplete SafeLink input is not represented as a completed review",()=>{
 assert.deepEqual(states({safeLink:["URL rejected: invalid URL"]}),{safety:"NOT_CHECKED",authenticity:"NOT_CHECKED",source:"NOT_IDENTIFIED"});
});

test("SafeLink risk indicators request review without claiming confirmed malware",()=>{
 assert.deepEqual(states({safeLink:["Verdict: REVIEW","HTTP_NOT_ENCRYPTED"]}),{safety:"REVIEW_REQUIRED",authenticity:"NOT_CHECKED",source:"URL_HOST_ONLY"});
});

test("QR review is limited to the decoded payload and does not prove destination safety",()=>{
 assert.deepEqual(states({qr:["Verdict: HIGH_RISK"]}),{safety:"REVIEW_REQUIRED",authenticity:"NOT_CHECKED",source:"QR_PAYLOAD_ONLY"});
});

test("QR image decoding alone does not establish a publisher or file authenticity",()=>{
 assert.deepEqual(states({qrImage:["Decoded QR codes: 1"]}),{safety:"NOT_CHECKED",authenticity:"NOT_CHECKED",source:"NOT_IDENTIFIED"});
});

test("report rendering and export consume the same three indicator builder",()=>{
 assert.match(app,/buildReportIndicators\(reportData\)/);
 assert.match(app,/THREE CORE INDICATORS/);
 const html=fs.readFileSync(new URL("../www/index.html",import.meta.url),"utf8");
 assert.match(html,/id="reportIndicators"/);
 assert.match(html,/\.indicator-grid/);
});
