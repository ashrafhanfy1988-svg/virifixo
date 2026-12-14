"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");

class FakeClassList {
  constructor(initial = []) { this.values = new Set(initial); }
  add(value) { this.values.add(value); }
  remove(value) { this.values.delete(value); }
  contains(value) { return this.values.has(value); }
  toggle(value, force) {
    if (force === undefined) force = !this.values.has(value);
    if (force) this.values.add(value); else this.values.delete(value);
    return force;
  }
}

class FakeElement {
  constructor(id = "") {
    this.id = id;
    this.tagName = String(id).toLowerCase();
    this.listeners = {};
    this.classList = new FakeClassList();
    this.children = [];
    this.dataset = {};
    this.style = {};
    this.value = "";
    this.textContent = "";
    this.className = "";
    this.accept = "";
    this.files = [];
    this.clickCount = 0;
    this.focusCount = 0;
  }
  addEventListener(type, callback) {
    (this.listeners[type] ||= []).push(callback);
  }
  async dispatch(type) {
    for (const callback of this.listeners[type] || []) await callback({ target: this });
  }
  click() {
    this.clickCount++;
    for (const callback of this.listeners.click || []) callback({ target: this });
  }
  focus() { this.focusCount++; }
  scrollIntoView() { this.scrolled = true; }
  closest(selector) { return this.ancestors?.[selector] || null; }
  querySelectorAll(selector) { return this.queryResults?.[selector] || []; }
  appendChild(node) { this.children.push(node); return node; }
  append(...nodes) { this.children.push(...nodes); }
  replaceChildren(...nodes) { this.children = nodes; }
}

function loadScript(path, globals) {
  vm.runInNewContext(fs.readFileSync(path, "utf8"), globals, { filename: path });
}

function launcherFixture() {
  const ids = [
    "verificationHub", "openVerificationHub", "closeVerificationHub",
    "verificationHubNote", "channel", "video", "workspace", "file"
  ];
  const elements = Object.fromEntries(ids.map(id => [id, new FakeElement(id)]));
  const channelWrap = new FakeElement("channelWrap");
  const videoWrap = new FakeElement("videoWrap");
  const filePanel = new FakeElement("filePanel");
  elements.channel.ancestors = { ".url-field": channelWrap };
  elements.video.ancestors = { ".url-field": videoWrap };
  elements.file.ancestors = { ".panel": filePanel };
  const choices = ["video-link", "channel-link", "image-file", "video-file"].map(type => {
    const button = new FakeElement(type);
    button.dataset.verifyType = type;
    return button;
  });
  elements.verificationHub.queryResults = { "[data-verify-type]": choices };
  const workspaceLink = new FakeElement("workspaceLink");
  const document = {
    getElementById: id => elements[id] || null,
    querySelector: selector => selector === 'a[href="#workspace"]' ? workspaceLink : null
  };
  loadScript("public/verification-hub.js", { document });
  return { elements, channelWrap, videoWrap, filePanel, choices, workspaceLink };
}

test("launcher opens and closes its four-choice selector", () => {
  const f = launcherFixture();
  f.elements.openVerificationHub.click();
  assert.equal(f.elements.verificationHub.classList.contains("hidden"), false);
  f.elements.closeVerificationHub.click();
  assert.equal(f.elements.verificationHub.classList.contains("hidden"), true);
  assert.equal(f.elements.openVerificationHub.focusCount, 1);
});

test("video and channel choices reveal only the matching YouTube field", () => {
  const f = launcherFixture();
  f.elements.channel.value = "old channel";
  f.elements.video.value = "old video";

  f.choices[0].click();
  assert.equal(f.elements.workspace.classList.contains("hidden"), false);
  assert.equal(f.channelWrap.classList.contains("hidden"), true);
  assert.equal(f.videoWrap.classList.contains("hidden"), false);
  assert.equal(f.elements.video.focusCount, 1);
  assert.equal(f.elements.channel.value, "");
  assert.equal(f.elements.video.value, "");
  assert.equal(f.elements.verificationHub.classList.contains("hidden"), true);

  f.elements.openVerificationHub.click();
  f.choices[1].click();
  assert.equal(f.channelWrap.classList.contains("hidden"), false);
  assert.equal(f.videoWrap.classList.contains("hidden"), true);
  assert.equal(f.elements.channel.focusCount, 1);
});

test("image and video choices set the appropriate file filter and open the picker", () => {
  const f = launcherFixture();
  f.choices[2].click();
  assert.equal(f.filePanel.classList.contains("hidden"), false);
  assert.equal(f.elements.file.accept, "image/jpeg,image/png,image/webp");
  assert.equal(f.elements.file.clickCount, 1);

  f.elements.openVerificationHub.click();
  f.choices[3].click();
  assert.equal(f.elements.file.accept, "video/*");
  assert.equal(f.elements.file.clickCount, 2);
});

test("direct workspace navigation restores both YouTube fields and the general file filter", () => {
  const f = launcherFixture();
  f.choices[2].click();
  f.channelWrap.classList.add("hidden");
  f.videoWrap.classList.add("hidden");
  f.workspaceLink.click();
  assert.equal(f.channelWrap.classList.contains("hidden"), false);
  assert.equal(f.videoWrap.classList.contains("hidden"), false);
  assert.equal(f.elements.file.accept, "video/*,image/jpeg,image/png,image/webp");
});

function pngFile({ size = 1000, width = 100, height = 100, validHeader = true } = {}) {
  const bytes = new Uint8Array(24);
  if (validHeader) {
    bytes.set([0x89, 0x50, 0x4e, 0x47], 0);
    bytes.set([0x49, 0x48, 0x44, 0x52], 12);
    const view = new DataView(bytes.buffer);
    view.setUint32(16, width, false);
    view.setUint32(20, height, false);
  }
  return {
    type: "image/png",
    size,
    slice() { return { arrayBuffer: async () => bytes.buffer }; }
  };
}

function jpegFile({ width = 100, height = 100 } = {}) {
  const bytes = new Uint8Array(21);
  bytes.set([0xff, 0xd8, 0xff, 0xc0, 0x00, 0x11, 0x08, (height >> 8) & 255, height & 255, (width >> 8) & 255, width & 255]);
  return { type: "image/jpeg", size: bytes.length, slice() { return { arrayBuffer: async () => bytes.buffer }; } };
}

function webpFile({ width = 100, height = 100, format = "VP8X" } = {}) {
  const bytes = new Uint8Array(30);
  bytes.set([0x52, 0x49, 0x46, 0x46], 0);
  bytes.set([0x57, 0x45, 0x42, 0x50], 8);
  bytes.set([...format].map(ch => ch.charCodeAt(0)), 12);
  const w = width - 1, h = height - 1;
  if (format === "VP8X") {
    bytes[24] = w & 255; bytes[25] = (w >> 8) & 255; bytes[26] = (w >> 16) & 255;
    bytes[27] = h & 255; bytes[28] = (h >> 8) & 255; bytes[29] = (h >> 16) & 255;
  } else if (format === "VP8L") {
    bytes[20] = 0x2f;
    bytes[21] = w & 255;
    bytes[22] = ((w >> 8) & 0x3f) | ((h & 0x03) << 6);
    bytes[23] = (h >> 2) & 255;
    bytes[24] = (h >> 10) & 0x0f;
  } else if (format === "VP8 ") {
    bytes[23] = 0x9d; bytes[24] = 0x01; bytes[25] = 0x2a;
    bytes[26] = w & 255; bytes[27] = (w >> 8) & 0x3f;
    bytes[28] = h & 255; bytes[29] = (h >> 8) & 0x3f;
  }
  return { type: "image/webp", size: bytes.length, slice() { return { arrayBuffer: async () => bytes.buffer }; } };
}

function qrFixture({ codes = [], supported = true, detectError = false } = {}) {
  const fileInput = new FakeElement("qrShieldFile");
  const status = new FakeElement("qrShieldStatus");
  const result = new FakeElement("qrShieldResult");
  const safeLinkUrl = new FakeElement("safeLinkUrl");
  const safeLinkAnalyze = new FakeElement("safeLinkAnalyze");
  const elements = { qrShieldFile: fileInput, qrShieldStatus: status, qrShieldResult: result, safeLinkUrl, safeLinkAnalyze };
  let bitmapClosed = false;
  let bitmapCreated = 0;
  class Detector {
    constructor(options) { this.options = options; }
    async detect(bitmap) { if (detectError) throw new Error("Synthetic decoder failure"); return codes; }
  }
  const window = supported
    ? { BarcodeDetector: Detector, createImageBitmap: async () => { bitmapCreated++; return { width: 100, height: 100, close() { bitmapClosed = true; } }; } }
    : {};
  const globals = {
    document: {
      getElementById: id => elements[id] || null,
      createElement: tag => new FakeElement(tag)
    },
    window,
    BarcodeDetector: Detector,
    createImageBitmap: window.createImageBitmap
  };
  loadScript("public/qrshield.js", globals);
  return { elements, get bitmapClosed() { return bitmapClosed; }, get bitmapCreated() { return bitmapCreated; } };
}

test("QR Shield decodes a URL as text and does not open it automatically", async () => {
  const url = "https://example.com/login";
  const f = qrFixture({ codes: [{ rawValue: url }] });
  f.elements.qrShieldFile.files = [pngFile()];
  await f.elements.qrShieldFile.dispatch("change");
  assert.equal(f.elements.qrShieldStatus.className, "status success");
  assert.equal(f.elements.qrShieldResult.style.display, "block");
  assert.equal(f.elements.qrShieldResult.children.length, 3);
  assert.equal(f.elements.safeLinkAnalyze.clickCount, 0);
  assert.equal(f.bitmapCreated, 1);
  assert.equal(f.bitmapClosed, true);

  const decodedCard = f.elements.qrShieldResult.children[1];
  const handoff = decodedCard.children.find(child => child.textContent.includes("Send text to SafeLink"));
  assert.ok(handoff, "explicit SafeLink handoff button should be rendered");
  handoff.click();
  assert.equal(f.elements.safeLinkUrl.value, url);
  assert.equal(f.elements.safeLinkAnalyze.clickCount, 1);
});

test("QR Shield treats non-URL payloads as inert text", async () => {
  const f = qrFixture({ codes: [{ rawValue: "WIFI:T:WPA;S:Guest;P:example;;" }] });
  f.elements.qrShieldFile.files = [{ ...pngFile(), type: "image/jpeg" }];
  await f.elements.qrShieldFile.dispatch("change");
  assert.equal(f.elements.qrShieldStatus.className, "status success");
  const card = f.elements.qrShieldResult.children[1];
  assert.equal(card.children.some(child => child.tagName === "button"), false);
});

test("QR Shield rejects oversized files before image decoding", async () => {
  const f = qrFixture();
  f.elements.qrShieldFile.files = [{ type: "image/png", size: 8 * 1024 * 1024 + 1 }];
  await f.elements.qrShieldFile.dispatch("change");
  assert.equal(f.bitmapCreated, 0);
  assert.match(f.elements.qrShieldStatus.textContent, /8 MB/);
  assert.equal(f.elements.qrShieldFile.value, "");
});

test("QR Shield reports unsupported browser APIs without decoding", async () => {
  const f = qrFixture({ supported: false });
  f.elements.qrShieldFile.files = [pngFile()];
  await f.elements.qrShieldFile.dispatch("change");
  assert.equal(f.bitmapCreated, 0);
  assert.match(f.elements.qrShieldStatus.textContent, /does not support local QR decoding/);
  assert.equal(f.elements.qrShieldFile.value, "");
});


test("QR Shield rejects oversized image dimensions before bitmap decoding", async () => {
  const f = qrFixture();
  f.elements.qrShieldFile.files = [pngFile({ width: 5000, height: 5000 })];
  await f.elements.qrShieldFile.dispatch("change");
  assert.equal(f.bitmapCreated, 0);
  assert.match(f.elements.qrShieldStatus.textContent, /20-megapixel/);
});

test("QR Shield fails closed when image dimensions cannot be read", async () => {
  const f = qrFixture();
  f.elements.qrShieldFile.files = [pngFile({ validHeader: false })];
  await f.elements.qrShieldFile.dispatch("change");
  assert.equal(f.bitmapCreated, 0);
  assert.match(f.elements.qrShieldStatus.textContent, /Could not safely read image dimensions/);
});


test("QR Shield preflights JPEG dimensions before decoding", async () => {
  const f = qrFixture();
  f.elements.qrShieldFile.files = [jpegFile()];
  await f.elements.qrShieldFile.dispatch("change");
  assert.equal(f.bitmapCreated, 1);
  assert.equal(f.bitmapClosed, true);
  assert.equal(f.elements.qrShieldStatus.className, "status ");
});

test("QR Shield preflights WebP VP8X dimensions before decoding", async () => {
  const f = qrFixture();
  f.elements.qrShieldFile.files = [webpFile()];
  await f.elements.qrShieldFile.dispatch("change");
  assert.equal(f.bitmapCreated, 1);
  assert.equal(f.bitmapClosed, true);
  assert.equal(f.elements.qrShieldStatus.className, "status ");
});


test("QR Shield preflights WebP VP8L dimensions before decoding", async () => {
  const f = qrFixture();
  f.elements.qrShieldFile.files = [webpFile({ format: "VP8L" })];
  await f.elements.qrShieldFile.dispatch("change");
  assert.equal(f.bitmapCreated, 1);
  assert.equal(f.bitmapClosed, true);
});

test("QR Shield preflights lossy WebP VP8 dimensions before decoding", async () => {
  const f = qrFixture();
  f.elements.qrShieldFile.files = [webpFile({ format: "VP8 " })];
  await f.elements.qrShieldFile.dispatch("change");
  assert.equal(f.bitmapCreated, 1);
  assert.equal(f.bitmapClosed, true);
});

test("QR Shield clears the file selection after a decoder error", async () => {
  const f = qrFixture({ detectError: true });
  f.elements.qrShieldFile.files = [pngFile()];
  await f.elements.qrShieldFile.dispatch("change");
  assert.match(f.elements.qrShieldStatus.textContent, /Synthetic decoder failure/);
  assert.equal(f.elements.qrShieldFile.value, "");
  assert.equal(f.bitmapClosed, true);
});

test("QR Shield displays multiple decoded QR payloads without auto-opening any", async () => {
  const f = qrFixture({ codes: [
    { rawValue: "https://example.com/one" },
    { rawValue: "WIFI:T:WPA;S:Guest;P:example;;" },
    { rawValue: "https://example.org/two" }
  ] });
  f.elements.qrShieldFile.files = [pngFile()];
  await f.elements.qrShieldFile.dispatch("change");
  assert.equal(f.elements.qrShieldResult.children.length, 5);
  assert.equal(f.elements.safeLinkAnalyze.clickCount, 0);
  assert.equal(f.elements.qrShieldStatus.className, "status success");
});
