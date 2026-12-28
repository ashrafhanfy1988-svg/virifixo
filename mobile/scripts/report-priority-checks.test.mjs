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
    "AI-GENERATED / MANIPULATED IMAGE",
    "AI-GENERATED / MANIPULATED VIDEO",
    "NOT TESTED — the uploaded file has not been scanned by an antivirus engine.",
    "NOT CHECKED — an image file cannot establish whether its uploader, account, or device was hacked.",
    "NOT TESTED — no AI image detector is connected; visual appearance alone is not proof."
  ]) assert.ok(app.includes(phrase),`Missing visible report check: ${phrase}`);
});

test("local URL indicators are not presented as a confirmed phishing or malware scan",()=>{
  assert.match(app,/LOCAL URL INDICATORS ONLY — this is not a confirmed phishing, reputation, or malware scan/);
  assert.match(app,/original download URL was not supplied/);
  assert.match(app,/an image file cannot establish whether its uploader, account, or device was hacked/);
  assert.match(app,/Local video preview/);
});

test("priority checks are inserted into the report summary before detailed report cards",()=>{
  assert.match(app,/summary\.appendChild\(checksPanel\)/);
  assert.ok(app.indexOf("summary.appendChild(checksPanel)")<app.indexOf("function add(title,lead,lines)"));
});

test("free report is explicitly preliminary and includes the four essential security answers",()=>{
  assert.match(app,/FREE PRELIMINARY REPORT/);
  for(const phrase of [
    "UPLOADED IMAGE / FILE — VIRUS SCAN",
    "DOWNLOAD LINK — PHISHING / MALWARE",
    "HACKED ACCOUNT / SOURCE",
    "AI-GENERATED / MANIPULATED IMAGE",
    "AI-GENERATED / MANIPULATED VIDEO"
  ]) assert.ok(app.includes(phrase),`Missing free-report item: ${phrase}`);
});

test("subscriber detail preview is separate and does not pretend payments are active",()=>{
  assert.match(app,/DETAILED REPORT — SUBSCRIBER FEATURE/);
  assert.match(app,/Subscription access is not activated yet/);
  assert.match(app,/No payment is requested or collected in this preview/);
  assert.match(app,/details\.hidden=true;details\.style\.display="none"/);
});

test("free report export contains the preliminary findings, not raw technical detail sections",()=>{
  const start=app.indexOf("function buildCheckReportText(){");
  const end=app.indexOf("\nfunction ",start+10);
  assert.ok(start>=0&&end>start);
  const builder=app.slice(start,end);
  assert.match(builder,/FREE PRELIMINARY EVIDENCE REPORT/);
  assert.match(builder,/CORE SECURITY CHECKS/);
  assert.match(builder,/PUBLIC SOURCE INFORMATION/);
  assert.doesNotMatch(builder,/UNIFIED ENGINE REGISTRY|LOCAL MEDIA|Description:|Channel ID:/);
});

test("extended evidence is not rendered into the browser before server-side subscription checks exist",()=>{
  const start=app.indexOf("function renderReport(){");
  const end=app.indexOf("\nfunction go(",start);
  assert.ok(start>=0&&end>start);
  const renderer=app.slice(start,end);
  const gate=renderer.indexOf("persistYoutubeReport();\n return;");
  const detailBuilder=renderer.indexOf("function add(title,lead,lines)");
  assert.ok(gate>=0,"missing fail-closed detail-rendering gate");
  assert.ok(detailBuilder>gate,"technical detail cards must remain unreachable in the client preview");
});
