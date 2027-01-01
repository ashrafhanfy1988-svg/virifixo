"use strict";
import { createRequire } from "node:module";
const require=createRequire(import.meta.url);
const test=require("node:test");
const assert=require("node:assert/strict");
const {collect}=require("../www/report-verdicts.js");

test("clean QR web URL uses combined result instead of generic decoder REVIEW",()=>{
 const result=collect(null,["Verdict: REVIEW","SafeLink local verdict: NO_OBVIOUS_FLAGS","Combined QR/SafeLink verdict: NO_OBVIOUS_FLAGS"]);
 assert.deepEqual(result,["NO_OBVIOUS_FLAGS"]);
});
test("QR combined warning remains a warning",()=>{
 const result=collect(null,["Verdict: REVIEW","Combined QR/SafeLink verdict: CAUTION"]);
 assert.deepEqual(result,["CAUTION"]);
});
test("QR combined high-risk verdict is never downgraded",()=>{
 const result=collect(null,["Verdict: REVIEW","Combined QR/SafeLink verdict: HIGH_RISK"]);
 assert.deepEqual(result,["HIGH_RISK"]);
});
test("QR block verdict is preserved",()=>{
 const result=collect(null,["Verdict: BLOCK","Combined QR/SafeLink verdict: BLOCK"]);
 assert.deepEqual(result,["BLOCK"]);
});
test("unsupported QR text does not escalate the overall report to a threat warning",()=>{
 const result=collect(null,["Type: UNKNOWN_TEXT","Verdict: REVIEW","Checked at: 2026-12-31T09:41:24.542Z"]);
 assert.deepEqual(result,[]);
});

test("non-web QR keeps its own verdict when no combined result exists",()=>{
 const result=collect(null,["Verdict: SENSITIVE","Privacy: decoded content is not uploaded"]);
 assert.deepEqual(result,["SENSITIVE"]);
});
test("standalone SafeLink report keeps its own verdict",()=>{
 const result=collect(["Verdict: REVIEW","Indicator: suspicious term"],null);
 assert.deepEqual(result,["REVIEW"]);
});
test("SafeLink and QR report verdicts remain independently represented",()=>{
 const result=collect(["Verdict: REVIEW"],["Verdict: REVIEW","Combined QR/SafeLink verdict: NO_OBVIOUS_FLAGS"]);
 assert.deepEqual(result,["REVIEW","NO_OBVIOUS_FLAGS"]);
});

test("PLAIN_TEXT QR payload does not escalate the report to a threat warning",()=>{
 const result=collect(null,["Type: PLAIN_TEXT","Verdict: REVIEW","Checked at: 2027-01-01T00:00:00.000Z"]);
 assert.deepEqual(result,[]);
});
