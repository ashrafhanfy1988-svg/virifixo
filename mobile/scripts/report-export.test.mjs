import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";

const app = fs.readFileSync(new URL("../www/app.js", import.meta.url), "utf8");
const html = fs.readFileSync(new URL("../www/index.html", import.meta.url), "utf8");
const tools = fs.readFileSync(new URL("../www/security-tools.js", import.meta.url), "utf8");

test("unified report actions are disabled until a check result exists", () => {
  for (const id of ["copyUnifiedReport", "shareUnifiedReport", "saveUnifiedReport", "printUnifiedReport"]) {
    assert.match(html, new RegExp('id="' + id + '"[^>]*disabled'));
  }
  assert.match(app, /function hasReportData\(\)/);
  assert.match(app, /function syncReportActions\(\)/);
  assert.match(app, /syncReportActions\(\);/);
  assert.match(app, /if\(!hasReportData\(\)\)return;/);
});

test("starting a new check clears stale results from other check categories", () => {
  assert.match(app, /function startNewReport\(preserve=\[\]\)/);
  assert.match(app, /\["youtube","youtubeError","media","safeLink","qr","qrImage"\]\.forEach/);
  assert.match(app, /window\.VIRIFIXOStartNewReport=startNewReport/);
  assert.match(app, /startNewReport\(\);reportData\.youtubeError=null/);
  assert.match(app, /startNewReport\(\);reportData\.media=null/);
  assert.match(tools, /VIRIFIXOStartNewReport\(\)/);
  assert.match(tools, /preserveQrImage\?\["qrImage"\]:\[\]/);
  assert.match(tools, /qrImageReviewPending=true/);
  assert.match(tools, /qrImageReviewPending=false/);
});

test("PDF print action is result-gated and uses the currently selected report language and direction", () => {
  assert.match(html, /id="printUnifiedReport"[^>]*disabled[^>]*data-en="Print \/ Save as PDF"[^>]*data-ar="طباعة \/ حفظ PDF"/);
  assert.match(app, /document\.getElementById\("printUnifiedReport"\)\.addEventListener\("click"/);
  assert.match(app, /if\(typeof window\.print!=="function"\)/);
  assert.match(app, /window\.print\(\)/);
  assert.match(html, /html\[dir="rtl"\] #report \{ direction:rtl !important; text-align:right !important; \}/);
  assert.match(html, /html\[dir="ltr"\] #report \{ direction:ltr !important; text-align:left !important; \}/);
  assert.match(app, /document\.documentElement\.dir=lang==="ar"\?"rtl":"ltr"/);
});
