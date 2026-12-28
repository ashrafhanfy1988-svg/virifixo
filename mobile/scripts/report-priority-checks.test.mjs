import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),"..");
const app=fs.readFileSync(path.join(root,"www","app.js"),"utf8");

test("unified report visibly lists image-file, download-link, hacked-source and AI checks",()=>{
  for(const phrase of [
    "UPLOADED IMAGE / FILE — VIRUS SCAN",
    "DOWNLOAD LINK — PHISHING / MALWARE",
    "HACKED ACCOUNT / SOURCE",
    "AI-GENERATED / MANIPULATED IMAGE",\n    "AI-GENERATED / MANIPULATED VIDEO",
    "NOT TESTED — the uploaded file has not been scanned by an antivirus engine.",
    "NOT CHECKED — an image file cannot establish whether its uploader, account, or device was hacked.",
    "NOT TESTED — no AI image detector is connected; visual appearance alone is not proof."
  ]) assert.ok(app.includes(phrase),`Missing visible report check: ${phrase}`);
});

test("local URL indicators are not presented as a confirmed phishing or malware scan",()=>{
  assert.match(app,/LOCAL URL INDICATORS ONLY — this is not a confirmed phishing, reputation, or malware scan/);
  assert.match(app,/original download URL was not supplied/);
  assert.match(app,/an image file cannot establish whether its uploader, account, or device was hacked/);\n  assert.match(app,/Local video preview/);
});

test("priority checks are inserted into the report summary before detailed report cards",()=>{
  assert.match(app,/summary\\.appendChild\\(checksPanel\\)/);
  assert.ok(app.indexOf("summary.appendChild(checksPanel)")<app.indexOf("function add(title,lead,lines)"));
});
