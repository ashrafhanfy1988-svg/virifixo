"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const http = require("node:http");
const { spawnSync } = require("node:child_process");
const { chromium } = require("playwright");

const publicDir = path.join(__dirname, "..", "public");
const mime = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".mp4": "video/mp4"
};

test("real browser extracts five frames from a local MP4 and restores playback position", async t => {
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), "virifixo-browser-"));
  const videoPath = path.join(tempDir, "sample.mp4");
  const generated = spawnSync("ffmpeg", [
    "-hide_banner", "-loglevel", "error", "-f", "lavfi",
    "-i", "testsrc2=size=320x180:rate=24",
    "-t", "12", "-an", "-c:v", "libx264", "-pix_fmt", "yuv420p",
    "-movflags", "+faststart", "-y", videoPath
  ], { encoding: "utf8" });

  assert.equal(generated.status, 0, "ffmpeg must generate a real MP4 fixture: " + generated.stderr);
  assert.ok(fs.statSync(videoPath).size > 10_000, "MP4 fixture must contain encoded video data");

  const server = http.createServer((req, res) => {
    const pathname = decodeURIComponent(new URL(req.url, "http://localhost").pathname);
    const relative = pathname === "/" ? "index.html" : pathname.slice(1);
    const filePath = path.resolve(publicDir, relative);
    if (!filePath.startsWith(publicDir + path.sep)) {
      res.writeHead(403).end();
      return;
    }
    fs.readFile(filePath, (error, data) => {
      if (error) {
        res.writeHead(404).end("Not found");
        return;
      }
      res.writeHead(200, {
        "Content-Type": mime[path.extname(filePath)] || "application/octet-stream",
        "Cache-Control": "no-store"
      });
      res.end(data);
    });
  });

  await new Promise((resolve, reject) => {
    server.once("error", reject);
    server.listen(0, "127.0.0.1", resolve);
  });
  t.after(() => new Promise(resolve => server.close(resolve)));
  t.after(() => fs.rmSync(tempDir, { recursive: true, force: true }));

  const address = server.address();
  const browser = await chromium.launch({ headless: true });
  t.after(() => browser.close());

  const page = await browser.newPage();
  await page.route("https://cdn.jsdelivr.net/**", route => route.abort());
  await page.goto("http://127.0.0.1:" + address.port + "/", { waitUntil: "domcontentloaded" });

  await page.locator("#file").setInputFiles({
    name: "sample.mp4",
    mimeType: "video/mp4",
    buffer: fs.readFileSync(videoPath)
  });

  await page.waitForFunction(() => {
    const video = document.querySelector("#videoPreview");
    return video && video.readyState >= 2 && Number.isFinite(video.duration) && video.duration > 0;
  }, null, { timeout: 15_000 });

  await page.evaluate(async () => {
    const video = document.querySelector("#videoPreview");
    video.currentTime = 3.5;
    await new Promise((resolve, reject) => {
      if (Math.abs(video.currentTime - 3.5) < 0.01 && !video.seeking) return resolve();
      video.addEventListener("seeked", resolve, { once: true });
      video.addEventListener("error", reject, { once: true });
    });
  });

  await page.locator("#captureFrames").click();
  await page.getByText(/Five frames extracted successfully/i).waitFor({ timeout: 20_000 });

  const result = await page.evaluate(async () => {
    const video = document.querySelector("#videoPreview");
    const images = [...document.querySelectorAll("#frames img")];
    await Promise.all(images.map(image => image.decode()));
    return {
      frameCount: images.length,
      imageWidths: images.map(image => image.naturalWidth),
      imageSourcesAreDataUrls: images.every(image => image.src.startsWith("data:image/")),
      playbackTime: video.currentTime,
      frameLabels: [...document.querySelectorAll("#frames small")].map(node => node.textContent)
    };
  });

  assert.equal(result.frameCount, 5, "exactly five frames must be rendered");
  assert.ok(result.imageWidths.every(width => width > 0), "all five extracted images must decode");
  assert.equal(result.imageSourcesAreDataUrls, true, "frames must be rendered from local canvas data URLs");
  assert.ok(Math.abs(result.playbackTime - 3.5) < 0.15,
    "video playback position must return to 3.5 seconds; actual: " + result.playbackTime);
  assert.match(result.frameLabels[0], /2\.00 sec/);
  assert.match(result.frameLabels[4], /10\.00 sec/);
});
