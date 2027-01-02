import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
const website=readFileSync(new URL("../../public/index.html",import.meta.url),"utf8");
const runtime=readFileSync(new URL("../../public/c2pa-runtime.js",import.meta.url),"utf8");

test("website loads its local C2PA runtime without embedding media upload behavior",()=>{
 assert.match(website,/<script type="module" src="\/c2pa-runtime\.js"><\/script>/);
 assert.match(runtime,/Reader\.fromBlob\(c2pa,file\.type,file,context\)/);
 assert.match(runtime,/remoteManifestFetch:false/);
 assert.match(runtime,/verifyTrust:false/);
 assert.doesNotMatch(runtime,/fetch\(file|FormData|XMLHttpRequest|navigator\.sendBeacon/);
});

test("website image report receives and displays C2PA provenance results",()=>{
 assert.match(website,/function buildImageVerificationReport\(file, exifReadSucceeded = true, c2pa = null, aiImage = null\)/);
 assert.match(website,/"C2PA Provenance \| بيانات مصدر C2PA": c\?\.status/);
 assert.match(website,/AI Origin Declaration \| تصريح أصل الذكاء الاصطناعي/);
 assert.match(website,/window\.VIRIFIXOC2PAResult = c2paResult/);
 assert.match(website,/window\.VIRIFIXOC2PAResult = null/);
});
