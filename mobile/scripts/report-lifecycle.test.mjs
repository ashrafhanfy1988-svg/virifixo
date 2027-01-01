"use strict";
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";

const app=fs.readFileSync(new URL("../www/app.js",import.meta.url),"utf8");
const tools=fs.readFileSync(new URL("../www/security-tools.js",import.meta.url),"utf8");
const html=fs.readFileSync(new URL("../www/index.html",import.meta.url),"utf8");

test("scan start timestamp is recorded when SafeLink and QR checks begin",()=>{
 assert.match(app,/addEventListener\("virifixo:analysis-start"/);
 assert.match(app,/clearReportExcept\(preserve\);\s*beginReport\(\)/);
 assert.doesNotMatch(app,/reportData\.meta\.scanStartedAt=null/);
 assert.match(tools,/notifyReportStart\("SafeLink"\)/);
 assert.match(tools,/notifyReportStart\("QR Shield"/);
 assert.match(tools,/notifyReportStart\("QR image"/);
 assert.match(tools,/checkedAt:new Date\(\)\.toISOString\(\)/);
});

test("starting a new category clears unrelated report evidence but QR image review preserves its own source image",()=>{
 assert.match(app,/function clearReportExcept\(keep\)/);
 assert.match(app,/detail\.preserveQrImage===true\?\["qrImage"\]:\[\]/);
 assert.match(tools,/window\.VIRIFIXOReviewingDecodedQr===true/);
 assert.match(tools,/window\.VIRIFIXOReviewingDecodedQr=true/);
 assert.match(tools,/window\.VIRIFIXOReportData\.qrImage=null/);
});

test("PDF HTML follows the selected Arabic RTL or English LTR language",()=>{
 assert.match(app,/const documentLang=lang==="ar"\?"ar":"en"/);
 assert.match(app,/direction=lang==="ar"\?"rtl":"ltr"/);
 assert.match(app,/direction:"\+direction\+";text-align:"\+alignment/);
 assert.match(app,/window\.VIRIFIXOAndroid\.printReport\(/);
 assert.match(html,/id="printUnifiedReport"/);
 assert.match(app,/documentElement\.dir=lang==="ar"\?"rtl":"ltr"/);
});
