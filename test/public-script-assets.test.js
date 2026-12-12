"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const publicDir = path.join(__dirname, "..", "public");
const html = fs.readFileSync(path.join(publicDir, "index.html"), "utf8");

test("all local script assets referenced by the public page exist", () => {
  const sources = [...html.matchAll(/<script\\b[^>]*\\bsrc=["']([^"']+)["'][^>]*>/gi)]
    .map(match => match[1])
    .filter(src => !/^(?:[a-z]+:)?\\/\\//i.test(src) && !src.startsWith("/"));

  assert.ok(sources.length > 0, "expected local script assets");
  for (const src of sources) {
    const assetPath = path.resolve(publicDir, src);
    assert.ok(assetPath.startsWith(publicDir + path.sep), "script path must stay inside public/: " + src);
    assert.ok(fs.existsSync(assetPath), "missing local script asset: " + src);
    assert.ok(fs.statSync(assetPath).isFile(), "script asset must be a file: " + src);
  }
});

test("video helper scripts load before the inline application script", () => {
  const seek = html.indexOf('<script src="video-seek.js"></script>');
  const frames = html.indexOf('<script src="video-frames.js"></script>');
  const inline = html.indexOf("<script>", frames);

  assert.ok(seek >= 0, "video-seek.js must be referenced");
  assert.ok(frames > seek, "video-frames.js must load after video-seek.js");
  assert.ok(inline > frames, "helpers must load before the inline application script");
});

test("relative video helper URLs resolve under the GitHub Pages project path", () => {
  const pageUrl = new URL("https://ashrafhanfy1988-svg.github.io/virifixo/public/");
  for (const asset of ["video-seek.js", "video-frames.js"]) {
    const resolved = new URL(asset, pageUrl);
    assert.equal(resolved.pathname, "/virifixo/public/" + asset);
  }
});
