import test from "node:test";
import { createRequire } from "node:module";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here=path.dirname(fileURLToPath(import.meta.url));
const require=createRequire(import.meta.url);
const source=fs.readFileSync(path.join(here,"../www/c2pa-provenance.js"),"utf8");
require(path.join(here,"../www/c2pa-provenance.js"));
const c2pa=globalThis.VIRIFIXOC2PA;
const internals=globalThis.VIRIFIXOC2PAInternals;

test("C2PA classifies valid manifest integrity without claiming signer trust",()=>{
 const result=internals.summarizeManifestStore({validation_state:"Valid",manifests:{active:{}},validation_results:{activeManifest:{failure:[],success:[{code:"claimSignature.valid"}]}}});
 assert.equal(result.status,"MANIFEST_VALID_TRUST_UNCHECKED");
 assert.match(result.summary,/trust was intentionally not checked/i);
});
test("C2PA classifies invalid signatures as manifest invalid",()=>{
 const result=internals.summarizeManifestStore({validation_state:"Invalid",manifests:{active:{}},validation_results:{activeManifest:{failure:[{code:"claimSignature.mismatch"}]}}});
 assert.equal(result.status,"MANIFEST_INVALID");
 assert.ok(result.evidence.failureCodes.includes("claimSignature.mismatch"));
});
test("C2PA distinguishes untrusted signer from failed integrity",()=>{
 const result=internals.summarizeManifestStore({validation_state:"Valid",manifests:{active:{}},validation_results:{activeManifest:{failure:[{code:"signingCredential.untrusted"}]}}});
 assert.equal(result.status,"MANIFEST_PRESENT_UNTRUSTED");
});
test("C2PA returns explicit no-manifest state when no reader is available through the summarizer",()=>{
 const result=internals.summarizeManifestStore(null);
 assert.equal(result.status,"MANIFEST_PRESENT_UNVERIFIED");
});
test("C2PA enforces supported MIME types and the 64 MB local limit",async()=>{
 assert.ok(c2pa.supportedMimeTypes.includes("image/jpeg"));
 const unsupported=await c2pa.analyze({type:"image/gif",size:12,arrayBuffer:async()=>new ArrayBuffer(12)});
 assert.equal(unsupported.status,"UNSUPPORTED_FORMAT");
 const tooLarge=await c2pa.analyze({type:"image/jpeg",size:c2pa.maxFileBytes+1,arrayBuffer:async()=>new ArrayBuffer(0)});
 assert.equal(tooLarge.status,"LIMIT_EXCEEDED");
});
test("C2PA verification disables remote trust, timestamp trust, manifest fetch and OCSP",()=>{
 assert.match(source,/verifyTrust:false/);
 assert.match(source,/verifyTimestampTrust:false/);
 assert.match(source,/remoteManifestFetch:false/);
 assert.match(source,/ocspFetch:false/);
 assert.match(source,/new URL\("\.\/vendor\/c2pa\/c2pa_worker\.js"/);
 assert.doesNotMatch(source,/FormData|sendBeacon|XMLHttpRequest/);
});
test("C2PA bundle is pinned and constrained to local app assets",()=>{
 const script=fs.readFileSync(path.join(here,"bundle-c2pa.mjs"),"utf8");
 const pkg=JSON.parse(fs.readFileSync(path.join(here,"../package.json"),"utf8"));
 assert.equal(pkg.dependencies["@contentauth/c2pa-web"],"0.17.5");
 assert.equal(pkg.devDependencies.esbuild,"0.28.2");
 assert.match(script,/c2pa_bg\.wasm/);
 assert.match(script,/c2pa_worker\.js/);
 assert.match(script,/no CDN dependency/i);
});
