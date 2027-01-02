import test from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
const require=createRequire(import.meta.url);
const links=require("../www/youtube-description-links.js");
const safe=require("../www/safelink-analyzer.js");

test("extracts and deduplicates public HTTP(S) URLs from a YouTube description",()=>{
 const found=links.extract("Visit https://example.com/a and https://example.com/a. Also https://example.org");
 assert.deepEqual(found,["https://example.com/a","https://example.org"]);
});

test("caps description link inspection at twenty URLs",()=>{
 const description=Array.from({length:25},(_,i)=>"https://host"+i+".example/path").join(" ");
 assert.equal(links.extract(description).length,20);
});

test("uses the existing local SafeLink analyzer without network requests",()=>{
 const result=links.analyze("Official: https://example.com\nSuspicious: http://login-example.com/verify",safe);
 assert.equal(result.length,2);
 assert.equal(result[0].verdict,"NO_OBVIOUS_FLAGS");
 assert.equal(result[1].verdict,"REVIEW");
 assert.ok(result[1].flags.some(flag=>flag.code==="HTTP_NOT_ENCRYPTED"||flag.code==="SENSITIVE_LANGUAGE"));
});

test("does not expose full URL paths, query strings, or tokens in report evidence",()=>{
 const result=links.analyze("https://example.com/reset?access_token=private-value",safe);
 assert.equal(result[0].host,"example.com");
 assert.equal(JSON.stringify(result).includes("private-value"),false);
});

test("returns no results when no analyzer is available",()=>{
 assert.deepEqual(links.analyze("https://example.com",{}),[]);
});

test("report evidence omits raw description text while preserving URL findings",()=>{
 const description="PRIVATE FULL DESCRIPTION TEXT https://example.com/login?token=secret-value";
 const evidence=links.toEvidence(description,safe);
 assert.equal(evidence.characterCount,description.length);
 assert.equal(evidence.rawDescriptionIncluded,false);
 assert.equal(evidence.scope,"LOCAL_URL_TEXT_ONLY");
 assert.equal(evidence.links[0].host,"example.com");
 assert.equal(JSON.stringify(evidence).includes("PRIVATE FULL DESCRIPTION TEXT"),false);
 assert.equal(JSON.stringify(evidence).includes("secret-value"),false);
});
