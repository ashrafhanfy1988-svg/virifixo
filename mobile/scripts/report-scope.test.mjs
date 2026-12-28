import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here=path.dirname(fileURLToPath(import.meta.url));
const source=fs.readFileSync(path.join(here,"../www/app.js"),"utf8");
const builderStart=source.indexOf("function buildCheckReportText(){");
const builderEnd=source.indexOf('\ndocument.getElementById("createCheckReport")',builderStart);
assert.ok(builderStart>=0&&builderEnd>builderStart,"unified report builder must exist");
const builder=source.slice(builderStart,builderEnd);
const renderStart=source.indexOf("function renderReport(){");
const renderEnd=source.indexOf("\nfunction go(",renderStart);
assert.ok(renderStart>=0&&renderEnd>renderStart,"report renderer must exist");
const renderer=source.slice(renderStart,renderEnd);

test("YouTube heading is emitted only when a YouTube check exists",()=>{
 assert.match(builder,/if\(hasYoutube\)\{\s*lines\.push\("","YOUTUBE"\)/);
 assert.doesNotMatch(builder,/const lines=\[[\s\S]*?"","YOUTUBE"\s*\]/);
});

test("image reports use image-specific pending checks, not video checks",()=>{
 assert.match(builder,/if\(hasMedia\)[\s\S]*?AI-generated \/ manipulated image analysis: NOT TESTED/);
 assert.match(builder,/Image authenticity: NOT ESTABLISHED/);
 assert.match(builder,/isVideoMedia\?"AI-generated \/ manipulated video analysis/);
 assert.match(renderer,/reportIsVideo\?tr\("AI-generated \/ manipulated video analysis/);
 assert.match(renderer,/Image authenticity: NOT ESTABLISHED/);
});

test("YouTube-only limitations are conditional and not appended to local image reports",()=>{
 assert.match(builder,/if\(hasYoutube\)lines\.push\("YouTube metadata describes public platform fields/);
 assert.match(renderer,/if\(reportHasYoutube\)limitations\.push/);
 assert.doesNotMatch(builder,/lines\.push\([\s\S]*?"Hacker \/ channel-account compromise: NOT CHECKED"\s*,\s*"Video authenticity: NOT ESTABLISHED"/);
});

test("C2PA result remains appended to the active local-media report",()=>{
 assert.match(source,/C2PA provenance status: "\+result\.status/);
 assert.match(source,/reportData\.meta&&reportData\.meta\.id===mediaReportId&&Array\.isArray\(reportData\.media\)/);
});
