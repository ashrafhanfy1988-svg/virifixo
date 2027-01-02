import test from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
const require=createRequire(import.meta.url);
const {summarizeManifestStore}=require("../www/c2pa-provenance.js");

test("reports no embedded credentials without claiming media is original",()=>{
 const result=summarizeManifestStore(null,false);
 assert.equal(result.status,"NO_CREDENTIALS_FOUND");
 assert.equal(result.manifestFound,false);
 assert.equal(result.aiDeclared,false);
});

test("extracts and labels a declared AI source from a valid C2PA manifest",()=>{
 const store={
  active_manifest:"urn:uuid:active",
  validation_state:"Valid",
  manifests:{"urn:uuid:active":{
   title:"sample.jpg",
   claim_generator:"ExampleEditor/2.0",
   assertions:[{label:"c2pa.actions.v2",data:{actions:[
    {action:"c2pa.created",digitalSourceType:"http://cv.iptc.org/newscodes/digitalsourcetype/trainedAlgorithmicMedia"}
   ]}}],
   ingredients:[{title:"source.jpg",relationship:"parentOf"}],
   signature_info:{issuer:"Example CA",time:"2026-01-01T00:00:00Z"}
  }},
  validation_status:[{code:"signingCredential.trusted",success:false,explanation:"Not trusted by configured roots"}]
 };
 const result=summarizeManifestStore(store,true);
 assert.equal(result.status,"VALID");
 assert.equal(result.aiDeclared,true);
 assert.equal(result.digitalSourceTypes.length,1);
 assert.equal(result.claimGenerator,"ExampleEditor/2.0");
 assert.equal(result.ingredients[0].title,"source.jpg");
 assert.equal(result.signature.issuer,"Example CA");
});

test("does not classify an absent AI declaration as proof of non-AI origin",()=>{
 const store={active_manifest:"urn:uuid:1",validation_state:"Trusted",manifests:{"urn:uuid:1":{assertions:[{label:"c2pa.actions",data:{actions:[{action:"c2pa.created",digitalSourceType:"http://cv.iptc.org/newscodes/digitalsourcetype/digitalCapture"}]}}]}}};
 const result=summarizeManifestStore(store,true);
 assert.equal(result.aiDeclared,false);
 assert.equal(result.status,"TRUSTED");
 assert.ok(result.digitalSourceTypes.includes("http://cv.iptc.org/newscodes/digitalsourcetype/digitalCapture"));
});

test("limits potentially sensitive manifest evidence before report rendering",()=>{
 const long="X".repeat(1000);
 const store={active_manifest:"a",validation_state:"Invalid",manifests:{a:{title:long,claim_generator:long,assertions:[],ingredients:[{title:long}],signature_info:{issuer:long}}},validation_status:[{code:long,explanation:long}]};
 const result=summarizeManifestStore(store,true);
 assert.equal(result.title.length,160);
 assert.equal(result.claimGenerator.length,200);
 assert.equal(result.ingredients[0].title.length,160);
 assert.equal(result.signature.issuer.length,240);
 assert.equal(result.validationStatus[0].code.length,160);
 assert.equal(result.validationStatus[0].explanation.length,500);
});

test("keeps an AI-origin declaration in an invalid manifest distinguishable from verified provenance",()=>{
 const store={active_manifest:"bad",validation_state:"Invalid",manifests:{bad:{assertions:[{label:"c2pa.actions",data:{actions:[{action:"c2pa.created",digitalSourceType:"http://cv.iptc.org/newscodes/digitalsourcetype/trainedAlgorithmicMedia"}]}}]}}};
 const result=summarizeManifestStore(store,true);
 assert.equal(result.aiDeclared,true);
 assert.equal(result.status,"INVALID");
});
