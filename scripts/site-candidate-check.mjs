import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import vm from "node:vm";

const html = readFileSync(new URL("../index.html", import.meta.url), "utf8");
assert.match(html, /<title>VIRIFIXO 6\.0/);
assert.match(html, /id="siteLanguageToggle"/);
assert.match(html, /data-language="en"/);
assert.match(html, /data-language="ar"/);
assert.match(html, /document\.documentElement\.dir=language==="ar"\?"rtl":"ltr"/);
assert.match(html, /data-i18n-/);
assert.match(html, /localStorage\.setItem\(KEY,language\)/);
assert.match(html, /privacy-policy\.html/);
assert.match(html, /terms-of-service\.html/);
assert.match(html, /review-guide\.html/);
assert.match(html, /https:\/\/virifixo-1\.onrender\.com/);
assert.match(html, /fetch\(API_BASE\s*\+\s*["']\/api\/verify["']/);
assert.doesNotMatch(html, /YOUTUBE_API_KEY\s*[:=]/);
assert.doesNotMatch(html, /AIza[0-9A-Za-z_-]{30,}/);

for (const path of ["privacy-policy.html", "terms-of-service.html", "review-guide.html"]) {
  assert.ok(existsSync(new URL("../" + path, import.meta.url)), "Missing website document: " + path);
}

const inlineScripts = [...html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)]
  .filter(([, attrs]) => !/\bsrc\s*=/.test(attrs))
  .map(([, , source], index) => ({ source, index }));
assert.ok(inlineScripts.length > 0, "Expected inline website scripts to validate");
for (const { source, index } of inlineScripts) {
  new vm.Script(source, { filename: "index-inline-" + (index + 1) + ".js" });
}

assert.match(html, /\.lang-en,\.lang-ar\{display:inline\}/);
assert.match(html, /html\[data-language="en"\] \.lang-ar\{display:none!important\}/);
assert.match(html, /html\[data-language="ar"\] \.lang-en\{display:none!important\}/);
assert.match(html, /let original=el\.getAttribute\(storage\)/);

console.log("Website candidate static checks passed: " + inlineScripts.length + " inline script(s), language toggle, local policy links, and server-only YouTube API boundary.");
