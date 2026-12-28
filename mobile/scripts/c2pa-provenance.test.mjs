import test from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import fs from "node:fs";
import path from "node:path";
const require=createRequire(import.meta.url);
require("../www/c2pa-provenance.js");
const c2pa=globalThis.VIRIFIXOC2PA;
const internals=globalThis.VIRIFIXOC2PAInternals;

test("C2PA manifest store without validation metadata remains inconclusive",()=>{
  const result=internals.summarizeManifestStore(null);
  assert.equal(result.status,"MANIFEST_PRESENT_UNVERIFIED");
  assert.match(result.summary,/conclusive validation state/i);
});
test("C2PA Valid state reports cryptographic integrity only and discloses signer trust is unchecked",()=>{
  const result=internals.summarizeManifestStore({validation_state:"Valid",manifests:{active:{}},validation_results:{activeManifest:{failure:[],success:[{code:"claimSignature.valid"}]}}});
  assert.equal(result.status,"MANIFEST_VALID_TRUST_UNCHECKED");
  assert.match(result.summary,/trust was intentionally not checked/i);
  assert.equal(result.evidence.manifestCount,1);
});
test("C2PA Trusted state is the only trusted-signer result",()=>{
  const result=internals.summarizeManifestStore({validation_state:"Trusted",manifests:{active:{}},validation_results:{activeManifest:{failure:[]}}});
  assert.equal(result.status,"MANIFEST_TRUSTED");
});
test("C2PA cryptographic failures are reported as invalid",()=>{
  const result=internals.summarizeManifestStore({validation_state:"Invalid",manifests:{active:{}},validation_results:{activeManifest:{failure:[{code:"assertion.dataHash.mismatch"}]}}});
  assert.equal(result.status,"MANIFEST_INVALID");
  assert.ok(result.evidence.failureCodes.includes("assertion.dataHash.mismatch"));
});
test("C2PA untrusted signer is distinct from broken manifest integrity",()=>{
  const result=internals.summarizeManifestStore({validation_state:"Valid",manifests:{active:{}},validation_results:{activeManifest:{failure:[{code:"signingCredential.untrusted"}]}}});
  assert.equal(result.status,"MANIFEST_PRESENT_UNTRUSTED");
});
test("C2PA supports only explicitly enabled media types and applies a local size limit",async()=>{
  assert.ok(c2pa.supportedMimeTypes.includes("image/jpeg"));
  const unsupported=await c2pa.analyze({type:"image/gif",size:12,arrayBuffer:async()=>new ArrayBuffer(12)});
  assert.equal(unsupported.status,"UNSUPPORTED_FORMAT");
  const tooLarge=await c2pa.analyze({type:"image/jpeg",size:c2pa.maxFileBytes+1,arrayBuffer:async()=>new ArrayBuffer(0)});
  assert.equal(tooLarge.status,"LIMIT_EXCEEDED");
});
test("C2PA reports the exact selected file size and the app rejects mismatched evidence",()=>{
  const source=fs.readFileSync(path.resolve(new URL("../www/c2pa-provenance.js",import.meta.url).pathname),"utf8");
  const app=fs.readFileSync(path.resolve(new URL("../www/app.js",import.meta.url).pathname),"utf8");
  assert.match(source,/fileSizeBytes:file\.size/);
  assert.match(app,/Selected file size: /);
  assert.match(app,/c2paFileSize=result&&result\.evidence&&result\.evidence\.fileSizeBytes/);
  assert.match(app,/sizeMismatch=Number\.isFinite\(c2paFileSize\)&&c2paFileSize!==file\.size/);
  assert.match(app,/C2PA evidence file size did not match the exact selected file/);
});
test("C2PA app adapter disables remote manifest and OCSP lookups",()=>{
  const source=fs.readFileSync(path.resolve(new URL("../www/c2pa-provenance.js",import.meta.url).pathname),"utf8");
  assert.match(source,/remoteManifestFetch:false/);
  assert.match(source,/ocspFetch:false/);
  assert.match(source,/verifyTrust:false/);
  assert.match(source,/verifyTimestampTrust:false/);
  assert.match(source,/new URL\("\.\/vendor\/c2pa\/c2pa_worker\.js"/);
  assert.doesNotMatch(source,/FormData|sendBeacon|XMLHttpRequest/);
  const html=fs.readFileSync(path.resolve(new URL("../www/index.html",import.meta.url).pathname),"utf8");
  assert.match(html,/script-src 'self' 'wasm-unsafe-eval'/);
  assert.doesNotMatch(html,/script-src[^;]*'unsafe-eval'/);
});
test("engine registry maps C2PA results without upgrading untested checks",()=>{
  const registry=require("../www/analysis-engine-registry.js");
  const report=registry.buildReport();
  registry.applyC2paResult(report,{status:"MANIFEST_VALID_TRUST_UNCHECKED",evidence:{validationState:"Valid"},limitations:["Signer trust was not checked."]});
  assert.equal(report.checks.find(x=>x.id==="c2pa_provenance").status,"MANIFEST_VALID_TRUST_UNCHECKED");
  assert.equal(report.checks.find(x=>x.id==="malware_scan").status,"NOT_TESTED");
  assert.equal(report.checks.find(x=>x.id==="ai_media_detection").status,"NOT_TESTED");
  assert.ok(report.limitations.some(item=>/AI detection and malware scanning remain NOT_TESTED/i.test(item)));
  assert.ok(report.limitations.some(item=>/C2PA status is reported separately/i.test(item)));
  assert.ok(!report.limitations.some(item=>/C2PA validation remain NOT_TESTED/i.test(item)));
});
test("Android C2PA bundle script uses the pinned official SDK and creates local worker and WASM assets",()=>{
  const script=fs.readFileSync(path.resolve(new URL("./bundle-c2pa.mjs",import.meta.url).pathname),"utf8");
  const pkg=JSON.parse(fs.readFileSync(path.resolve(new URL("../package.json",import.meta.url).pathname),"utf8"));
  assert.equal(pkg.dependencies["@contentauth/c2pa-web"],"0.17.5");
  assert.equal(pkg.devDependencies.esbuild,"0.28.2");
  assert.match(script,/c2pa_worker\.js/);
  assert.match(script,/c2pa_bg\.wasm/);
  assert.match(script,/no CDN dependency/i);
});

test("C2PA evidence status, summary and limitations are localized in Arabic reports",()=>{
  const app=fs.readFileSync(path.resolve(new URL("../www/app.js",import.meta.url).pathname),"utf8");
  assert.match(app,/function localizeC2paCheck\(check\)/);
  assert.match(app,/سليم تشفيرياً؛ موثوقية الموقّع غير متحقق منها/);
  assert.match(app,/لم يتم العثور على بيانات اعتماد محتوى C2PA في هذا الملف/);
  assert.match(app,/صحة بيان C2PA لا تثبت أن المشهد المصوّر حقيقي/);
  assert.match(app,/checks\.map\(rawCheck=>\{/);
});
