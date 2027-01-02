import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
const root=path.resolve(new URL("..",import.meta.url).pathname);
const require=createRequire(import.meta.url);
require("../www/c2pa-provenance.js");
const api=globalThis.VIRIFIXOC2PA;
const internals=globalThis.VIRIFIXOC2PAInternals;

test("C2PA distinguishes absent manifests from verified provenance",()=>{
 const absent=internals.summarizeManifestStore(null);
 assert.equal(absent.status,"NO_MANIFEST_FOUND");
 const source=fs.readFileSync(path.join(root,"www/c2pa-provenance.js"),"utf8");
 assert.match(source,/status:"NO_MANIFEST_FOUND"/);
});

test("valid C2PA signature does not imply trusted signer",()=>{
 const result=internals.summarizeManifestStore({validation_state:"Valid",manifests:{active:{}},validation_results:{activeManifest:{failure:[]}}});
 assert.equal(result.status,"MANIFEST_VALID_TRUST_UNCHECKED");
 assert.match(result.limitations.join(" "),/No online trust-list/i);
});
test("trusted signer and invalid manifest are distinct outcomes",()=>{
 const trusted=internals.summarizeManifestStore({validation_state:"Trusted",manifests:{active:{}},validation_results:{activeManifest:{failure:[]}}});
 const invalid=internals.summarizeManifestStore({validation_state:"Invalid",manifests:{active:{}},validation_results:{activeManifest:{failure:[{code:"claimSignature.mismatch"}]}}});
 assert.equal(trusted.status,"MANIFEST_TRUSTED");
 assert.equal(invalid.status,"MANIFEST_INVALID");
});
test("untrusted signer is not confused with broken cryptographic integrity",()=>{
 const result=internals.summarizeManifestStore({validation_state:"Valid",manifests:{active:{}},validation_results:{activeManifest:{failure:[{code:"signingCredential.untrusted"}]}}});
 assert.equal(result.status,"MANIFEST_PRESENT_UNTRUSTED");
});
test("unsupported formats and oversized media do not initialize or read the engine",async()=>{
 const unsupported=await api.analyze({type:"image/gif",size:12,arrayBuffer:async()=>new ArrayBuffer(12)});
 const large=await api.analyze({type:"image/jpeg",size:api.maxFileBytes+1,arrayBuffer:async()=>new ArrayBuffer(0)});
 assert.equal(unsupported.status,"UNSUPPORTED_FORMAT");
 assert.equal(large.status,"LIMIT_EXCEEDED");
 assert.ok(api.supportedMimeTypes.includes("image/jpeg"));
 assert.ok(api.supportedMimeTypes.includes("video/mp4"));
});
test("C2PA validation is local-only and does not perform trust or remote manifest requests",()=>{
 const source=fs.readFileSync(path.join(root,"www/c2pa-provenance.js"),"utf8");
 assert.match(source,/remoteManifestFetch:false/);
 assert.match(source,/ocspFetch:false/);
 assert.match(source,/verifyTrust:false/);
 assert.match(source,/verifyTimestampTrust:false/);
 assert.match(source,/processing:"local WebAssembly worker"/);
 assert.doesNotMatch(source,/FormData|sendBeacon|XMLHttpRequest/);
});
test("the media report presents C2PA separately and keeps malware and AI checks independent",()=>{
 const app=fs.readFileSync(path.join(root,"www/app.js"),"utf8");
 const html=fs.readFileSync(path.join(root,"www/index.html"),"utf8");
 assert.match(app,/C2PA SOURCE PROVENANCE/);
 assert.match(app,/reportData\.c2pa=result/);
 assert.match(app,/MANIFEST_INVALID/);
 assert.match(app,/Malware and AI detection remain separate checks/);
 assert.match(app,/C2PA SOURCE PROVENANCE.*c2paSummaryText/s);
 assert.match(html,/script-src 'self' 'wasm-unsafe-eval'/);
 assert.match(html,/src="c2pa-provenance.js" defer/);
 assert.match(html,/src="c2pa-provenance.js" defer[\s\S]*src="app.js" defer/);
});
test("C2PA report text and PDF document follow the selected Arabic or English language",()=>{
 const app=fs.readFileSync(path.join(root,"www/app.js"),"utf8");
 assert.match(app,/function c2paExportStatusLabel\(status\)/);
 assert.match(app,/function c2paExportLimitation\(value\)/);
 assert.match(app,/tr\("C2PA SOURCE PROVENANCE","بيانات مصدر C2PA"\)/);
 assert.match(app,/tr\("Status: ","الحالة: "\)\+c2paExportStatusLabel\(status\)/);
 assert.match(app,/tr\("Limitation: ","قيد: "\)\+c2paExportLimitation\(limitation\)/);
 assert.match(app,/documentLanguage=lang==="ar"\?"ar":"en"/);
 assert.match(app,/documentDirection=lang==="ar"\?"rtl":"ltr"/);
 assert.match(app,/printReport\(tr\("VIRIFIXO Evidence Report","تقرير أدلة VIRIFIXO"\)/);
});
test("Android build bundles the pinned C2PA SDK, worker and WASM locally",()=>{
 const pkg=JSON.parse(fs.readFileSync(path.join(root,"package.json"),"utf8"));
 const script=fs.readFileSync(path.join(root,"scripts/bundle-c2pa.mjs"),"utf8");
 const workflow=fs.readFileSync(path.resolve(root,"../.github/workflows/android-debug.yml"),"utf8");
 assert.equal(pkg.dependencies["@contentauth/c2pa-web"],"0.17.5");
 assert.equal(pkg.devDependencies.esbuild,"0.28.2");
 assert.match(script,/c2pa_worker\.js/);
 assert.match(script,/c2pa_bg\.wasm/);
 assert.match(workflow,/node scripts\/bundle-c2pa\.mjs/);
 assert.match(workflow,/9437184/);
});


test("empty C2PA store is not misreported as a manifest being present",()=>{
 const result=internals.summarizeManifestStore({});
 assert.equal(result.status,"NO_MANIFEST_FOUND");
 assert.equal(result.evidence.manifestCount,0);
});


test("report does not imply public Facebook or phone searches were performed",()=>{
 const app=fs.readFileSync(path.join(root,"www/app.js"),"utf8");
 assert.ok(app.includes('Public Facebook page/profile: ')&&app.includes('NOT LOOKED UP IN THIS CHECK'));
 assert.ok(app.includes('Public business/contact phone: ')&&app.includes('NOT LOOKED UP IN THIS CHECK'));
});


test("explicit signer trust failure overrides a contradictory Trusted summary state",()=>{
 const result=internals.summarizeManifestStore({validation_state:"Trusted",manifests:{active:{}},validation_results:{activeManifest:{failure:[{code:"signingCredential.untrusted"}]}}});
 assert.equal(result.status,"MANIFEST_PRESENT_UNTRUSTED");
});
