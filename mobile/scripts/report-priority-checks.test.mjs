import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),"..");
const app=fs.readFileSync(path.join(root,"www","app.js"),"utf8");

test("unified report visibly lists virus, phishing, account compromise and AI checks",()=>{
  for(const phrase of [
    "VIRUS / MALWARE",
    "HACK / PHISHING LINK",
    "ACCOUNT / CHANNEL COMPROMISE",
    "AI-GENERATED / MANIPULATED MEDIA",
    "NOT TESTED — no antivirus engine is connected.",
    "NOT CHECKED — VIRIFIXO does not inspect account security",
    "NOT TESTED — no AI media detection model is connected."
  ]) assert.ok(app.includes(phrase),`Missing visible report check: ${phrase}`);
});

test("local URL indicators are not presented as a confirmed phishing or malware scan",()=>{
  assert.match(app,/LOCAL URL INDICATORS ONLY — not a confirmed phishing or malware scan/);
});

test("priority checks are inserted into the report summary before detailed report cards",()=>{
  assert.match(app,/summary\.appendChild\(checksPanel\)/);
  assert.ok(app.indexOf("summary.appendChild(checksPanel)")<app.indexOf("function add(title,lead,lines)"));
});
