import test from "node:test";
import { readFileSync } from "node:fs";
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

test("website loads the shared SafeLink analyzer before YouTube description URL inspection",()=>{
 const website=readFileSync(new URL("../../public/index.html",import.meta.url),"utf8");
 const safeIndex=website.indexOf('<script src="/safelink-analyzer.js" defer>');
 const linksIndex=website.indexOf('<script src="/youtube-description-links.js" defer>');
 assert.ok(safeIndex>=0&&linksIndex>safeIndex);
 assert.match(website,/Description Link Review/);
 assert.match(website,/No DNS, reputation, redirects, destination-page content, or antivirus check was performed/);
});

test("website and Android use the same local URL-text analysis modules",()=>{
 const mobileSafe=readFileSync(new URL("../www/safelink-analyzer.js",import.meta.url),"utf8");
 const publicSafe=readFileSync(new URL("../../public/safelink-analyzer.js",import.meta.url),"utf8");
 const mobileLinks=readFileSync(new URL("../www/youtube-description-links.js",import.meta.url),"utf8");
 const publicLinks=readFileSync(new URL("../../public/youtube-description-links.js",import.meta.url),"utf8");
 assert.equal(publicSafe,mobileSafe);
 assert.equal(publicLinks,mobileLinks);
});

test("keeps the user-facing YouTube report focused on source evidence, not engagement counters",()=>{
 const app=readFileSync(new URL("../www/app.js",import.meta.url),"utf8");
 const start=app.indexOf("const y=reportData.youtube");
 const summaryStart=app.indexOf("const lines=[",start);
 const summaryEnd=app.indexOf("];",summaryStart);
 assert.ok(start>=0&&summaryStart>start&&summaryEnd>summaryStart);
 const summary=app.slice(summaryStart,summaryEnd);
 assert.doesNotMatch(summary,/Channel ID:|Views:|Likes:|Comments:|Subscribers:|Video count:|Total views:/);
 const website=readFileSync(new URL("../../public/index.html",import.meta.url),"utf8");
 assert.match(website,/statistics\|description/);
});

test("YouTube result panel hides raw IDs, engagement counters, duration and full description",()=>{
 const app=readFileSync(new URL("../www/app.js",import.meta.url),"utf8");
 const start=app.indexOf("function renderYoutubeResult(data)");
 const end=app.indexOf("// No provider is trusted by default",start);
 assert.ok(start>=0&&end>start);
 const panel=app.slice(start,end);
 const forbidden=[
  'add(tr("Channel ID"','add(tr("Video ID"','add(tr("Views"','add(tr("Likes"',
  'add(tr("Comments"','add(tr("Duration"','add(tr("Subscribers"','add(tr("Total views"'
 ];
 for(const entry of forbidden)assert.equal(panel.includes(entry),false);
 assert.equal(panel.includes("description.textContent=data.description"),false);
 assert.equal(panel.includes("createElement(\"details\")"),false);
 assert.match(panel,/Description links reviewed/);
 assert.match(panel,/Open public YouTube channel/);
});
