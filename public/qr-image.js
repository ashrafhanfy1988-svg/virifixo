"use strict";

(function attachQrImage(root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  if (root) root.VIRIFIXOQrImage = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function createQrImage() {
  const MAX_IMAGE_BYTES = 10 * 1024 * 1024;
  const MAX_PAYLOAD_LENGTH = 4096;
  const MAX_CODES = 20;
  const MAX_IMAGE_PIXELS = 40000000;
  const SUPPORTED_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);

  function validateQrImageFile(file) {
    if (!file || !SUPPORTED_TYPES.has(file.type)) return "UNSUPPORTED_TYPE";
    if (!Number.isFinite(file.size) || file.size <= 0 || file.size > MAX_IMAGE_BYTES) return "INVALID_SIZE";
    return null;
  }

  async function decodeQrImageFile(file, environment) {
    const env = environment || globalThis;
    const validationError = validateQrImageFile(file);
    if (validationError) return { ok:false, error:validationError };
    if (typeof env.BarcodeDetector !== "function" || typeof env.createImageBitmap !== "function") {
      return { ok:false, error:"UNSUPPORTED_BROWSER" };
    }

    let bitmap;
    try {
      const detector = new env.BarcodeDetector({ formats:["qr_code"] });
      bitmap = await env.createImageBitmap(file);
      const width = Number(bitmap && bitmap.width);
      const height = Number(bitmap && bitmap.height);
      if (!Number.isFinite(width) || !Number.isFinite(height) ||
          width <= 0 || height <= 0 || width * height > MAX_IMAGE_PIXELS) {
        return { ok:false, error:"IMAGE_DIMENSIONS_TOO_LARGE" };
      }
      const detected = await detector.detect(bitmap);
      const uniquePayloads = [...new Set(
        (Array.isArray(detected) ? detected : [])
          .map(code => code && code.rawValue)
          .filter(value => typeof value === "string" && value.length > 0)
      )];
      const oversizedCount = uniquePayloads.filter(value => value.length > MAX_PAYLOAD_LENGTH).length;
      const payloads = uniquePayloads.filter(value => value.length <= MAX_PAYLOAD_LENGTH).slice(0, MAX_CODES);
      return {
        ok:true,
        payloads,
        oversizedCount,
        skippedCount:Math.max(0, uniquePayloads.length - payloads.length - oversizedCount),
        truncated:uniquePayloads.length > MAX_CODES + oversizedCount
      };
    } catch {
      return { ok:false, error:"DECODE_FAILED" };
    } finally {
      if (bitmap && typeof bitmap.close === "function") bitmap.close();
    }
  }

  return { MAX_IMAGE_BYTES, MAX_PAYLOAD_LENGTH, MAX_CODES, MAX_IMAGE_PIXELS, validateQrImageFile, decodeQrImageFile };
});
