import assert from "node:assert/strict";
import http from "node:http";
import { readFile, stat } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { deflateSync } from "node:zlib";
import { chromium } from "playwright";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const mime = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".json": "application/json; charset=utf-8"
};

function crc32(buffer) {
  let crc = 0xffffffff;
  for (const byte of buffer) {
    crc ^= byte;
    for (let bit = 0; bit < 8; bit++) crc = (crc >>> 1) ^ (0xedb88320 & -(crc & 1));
  }
  return (crc ^ 0xffffffff) >>> 0;
}
function pngChunk(type, data) {
  const name = Buffer.from(type);
  const length = Buffer.alloc(4);
  length.writeUInt32BE(data.length);
  const checksum = Buffer.alloc(4);
  checksum.writeUInt32BE(crc32(Buffer.concat([name, data])));
  return Buffer.concat([length, name, data, checksum]);
}
function onePixelPng() {
  const signature = Buffer.from([137,80,78,71,13,10,26,10]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(1, 0);
  ihdr.writeUInt32BE(1, 4);
  ihdr[8] = 8;
  ihdr[9] = 6;
  const imageData = deflateSync(Buffer.from([0, 30, 120, 220, 255]));
  return Buffer.concat([signature, pngChunk("IHDR", ihdr), pngChunk("IDAT", imageData), pngChunk("IEND", Buffer.alloc(0))]);
}

const server = http.createServer(async (request, response) => {
  try {
    const pathname = decodeURIComponent(new URL(request.url, "http://127.0.0.1").pathname);
    let file = path.resolve(root, "." + pathname);
    if (file !== root && !file.startsWith(root + path.sep)) throw new Error("Path outside repository root");
    const info = await stat(file);
    if (info.isDirectory()) file = path.join(file, "index.html");
    const body = await readFile(file);
    response.writeHead(200, {
      "content-type": mime[path.extname(file).toLowerCase()] || "application/octet-stream",
      "cache-control": "no-store",
      "x-content-type-options": "nosniff"
    });
    response.end(body);
  } catch {
    response.writeHead(404, { "content-type": "text/plain; charset=utf-8" });
    response.end("Not found");
  }
});

await new Promise(resolve => server.listen(0, "127.0.0.1", resolve));
const address = server.address();
const browser = await chromium.launch({ headless: true });
const page = await browser.newPage();
const pageErrors = [];
page.on("pageerror", error => pageErrors.push(error.message));

try {
  await page.goto(`http://127.0.0.1:${address.port}/safety-center/`, { waitUntil: "networkidle" });
  await page.waitForSelector("#home:not([hidden])");

  // YouTube screen should be a compact result; the unified report is the only detailed evidence view.
  await page.route("**/api/verify", route => route.fulfill({
    status: 200,
    contentType: "application/json",
    body: JSON.stringify({
      ok: true, type: "video", videoId: "iMIl91hHp_I", title: "HD",
      channelTitle: "SC Football", channelId: "UC3krBCT42NemerWho_ENs0w",
      description: "Long description should remain in the full evidence report only.",
      source: "YouTube Data API v3", note: "Public metadata only",
      statistics: { views: 2679796, likes: 13695, comments: 255, durationSeconds: 544, publishDate: "2020-11-12T23:14:47Z" }
    })
  }));
  await page.click('[data-go="youtube"]');
  await page.locator("#youtubeUrl").fill("https://www.youtube.com/watch?v=iMIl91hHp_I");
  await page.click("#verifyYoutube");
  await page.waitForSelector("#report:not([hidden])");
  await page.click('nav [data-go="youtube"]');
  const youtubePanel = await page.locator("#youtubeResults").innerText();
  assert.match(youtubePanel, /Public YouTube metadata retrieved/);
  assert.match(youtubePanel, /SC Football/);
  assert.doesNotMatch(youtubePanel, /2679796|Long description|UC3krBCT42NemerWho_ENs0w/);
  assert.equal(await page.locator("#youtubeResults img").count(), 0);
  await page.click('[data-go="report"]');
  await page.waitForFunction(() => document.querySelector("#reportDetails")?.textContent.includes("2679796"));
  assert.equal(await page.locator("#reportDetails .evidence-line").count() > 0, true);
  assert.equal(await page.locator("#reportDetails .evidence-line").first().getAttribute("dir"), "auto");
  await page.evaluate(() => window.VIRIFIXOReportData.youtube = null);
  await page.evaluate(() => window.VIRIFIXOClearReportExcept(null));
  await page.evaluate(() => document.querySelector("#refreshReport").click());
  await page.waitForFunction(() => document.querySelector("#reportSummary")?.textContent.includes("NO RESULT YET"));
  await page.click('[data-go="home"]');
  assert.match(await page.locator("#reportSummary").textContent(), /NO RESULT YET|No checks have been completed yet/);

  await page.click("#language");
  assert.equal(await page.locator("html").getAttribute("lang"), "ar");
  assert.equal(await page.locator("html").getAttribute("dir"), "rtl");
  await page.click("#language");
  assert.equal(await page.locator("html").getAttribute("lang"), "en");
  assert.equal(await page.locator("html").getAttribute("dir"), "ltr");

  const png = onePixelPng();
  await page.click('[data-go="media"]');
  await page.locator("#mediaFile").setInputFiles({ name: "local-fixture.png", mimeType: "image/png", buffer: png });
  await page.click("#analyzeMedia");
  await page.waitForFunction(() => document.querySelector("#report") && !document.querySelector("#report").hidden);
  await page.waitForFunction(() => document.querySelector("#reportDetails")?.textContent.includes("C2PA source provenance: NOT CHECKED in this web build"));
  const details = await page.locator("#reportDetails").textContent();
  assert.match(details, /VIRUSES \/ MALWARE|Virus \/ malware scan/i);
  assert.match(details, /C2PA source provenance: NOT CHECKED in this web build/);
  assert.match(details, /AI-generated image detection: NOT ANALYZED/);

  await page.evaluate(() => {
    window.__printCalled = false;
    window.print = () => { window.__printCalled = true; };
  });
  await page.click("#printUnifiedReport");
  assert.equal(await page.evaluate(() => window.__printCalled), true);
  await page.evaluate(() => document.body.dispatchEvent(new Event("afterprint")));
  await page.evaluate(() => document.body.classList.add("print-report"));
  const pdf = await page.pdf({ format: "A4", printBackground: true });
  assert.equal(pdf.subarray(0, 4).toString("ascii"), "%PDF");
  assert.ok(pdf.length > 1000, "PDF print rendering should produce a non-empty A4 document");
  await page.evaluate(() => document.body.classList.remove("print-report"));

  await page.click("#newCheckFromReport");
  await page.waitForSelector("#home:not([hidden])");
  assert.match(await page.locator("#reportSummary").textContent(), /NO RESULT YET|No checks have been completed yet/);
  assert.equal(await page.locator("#mediaFile").inputValue(), "");

  // Video reports must use video-specific AI-analysis language, never image wording.
  await page.click('nav [data-go="media"]');
  await page.locator("#mediaFile").setInputFiles({ name: "local-fixture.mp4", mimeType: "video/mp4", buffer: Buffer.from("local video test fixture") });
  await page.click("#analyzeMedia");
  await page.waitForSelector("#report:not([hidden])");
  const videoDetails = await page.locator("#reportDetails").textContent();
  assert.match(videoDetails, /AI-generated video \/ visual manipulation detection: NOT ANALYZED/);
  assert.doesNotMatch(videoDetails, /AI-generated image detection: NOT ANALYZED/);
  const aiCard = page.locator('#safetyStatusCards [data-category="ai"]');
  const aiCardDetail = await aiCard.getAttribute("data-detail");
  assert.match(aiCardDetail, /AI-video or deepfake detector/);
  assert.match(await aiCard.locator("strong").textContent(), /AI-VIDEO/);
  assert.doesNotMatch(aiCardDetail, /AI-image detector/);
  await page.click("#language");
  assert.equal(await page.locator("html").getAttribute("dir"), "rtl");
  const arabicVideoDetail = await aiCard.getAttribute("data-detail");
  assert.match(arabicVideoDetail, /كاشف موثوق للفيديو المولد/);
  assert.match(await aiCard.locator("strong").textContent(), /الفيديو المولد/);
  const visualCardDetail = await page.locator('#safetyStatusCards [data-category="visual"]').getAttribute("data-detail");
  assert.match(visualCardDetail, /لم يتم استخراج إطارات/);
  await page.click("#language");
  assert.equal(await page.locator("html").getAttribute("dir"), "ltr");
  await page.click("#newCheckFromReport");
  await page.waitForSelector("#home:not([hidden])");

  // Hold SHA-256 completion, start a new check, then release the old result.
  await page.click('[data-go="media"]');
  await page.locator("#mediaFile").setInputFiles({ name: "race-fixture.png", mimeType: "image/png", buffer: png });
  await page.evaluate(() => {
    const subtle = window.crypto.subtle;
    const original = subtle.digest.bind(subtle);
    window.__originalDigest = original;
    subtle.digest = (algorithm, data) => new Promise(resolve => {
      window.__resolveDigest = () => original(algorithm, data).then(resolve);
    });
  });
  await page.click("#analyzeMedia");
  await page.waitForFunction(() => typeof window.__resolveDigest === "function");
  await page.click(".report-shortcut");
  await page.click("#newCheckFromReport");
  await page.evaluate(() => { window.__resolveDigest(); window.crypto.subtle.digest = window.__originalDigest; });
  await page.waitForTimeout(100);
  assert.equal(await page.locator("#home").isVisible(), true);
  assert.match(await page.locator("#reportSummary").textContent(), /NO RESULT YET|No checks have been completed yet/);

  // Hold QR decoding, start a new check, then release the stale decoder result.
  await page.evaluate(() => {
    const decoder = window.VIRIFIXOQrImage;
    window.__qrDecodeStarted = false;
    window.VIRIFIXOQrImage = {
      ...decoder,
      decodeQrImageFile: () => new Promise(resolve => {
        window.__qrDecodeStarted = true;
        window.__resolveQrDecode = resolve;
      })
    };
  });
  await page.click('[data-go="qr"]');
  await page.locator("#qrImage").setInputFiles({ name: "qr-race.png", mimeType: "image/png", buffer: png });
  await page.click("#qrScanImage");
  await page.waitForFunction(() => window.__qrDecodeStarted === true);
  await page.click(".report-shortcut");
  await page.click("#newCheckFromReport");
  await page.evaluate(() => window.__resolveQrDecode({
    ok: true,
    payloads: ["https://example.com"],
    oversizedCount: 0,
    skippedCount: 0,
    truncated: false
  }));
  await page.waitForTimeout(100);
  assert.equal(await page.locator("#home").isVisible(), true);
  assert.match(await page.locator("#reportSummary").textContent(), /NO RESULT YET|No checks have been completed yet/);

  assert.deepEqual(pageErrors, [], "Browser page should not emit uncaught JavaScript errors");
  console.log("Safety Center browser acceptance passed: bilingual RTL/LTR, local image report, C2PA disclosure, A4 PDF rendering, New Check reset, and stale media/QR result isolation.");
} finally {
  await browser.close();
  await new Promise(resolve => server.close(resolve));
}
