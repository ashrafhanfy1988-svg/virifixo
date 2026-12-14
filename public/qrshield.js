"use strict";

(() => {
  const fileInput = document.getElementById("qrShieldFile");
  const status = document.getElementById("qrShieldStatus");
  const result = document.getElementById("qrShieldResult");
  if (!fileInput || !status || !result) return;

  const setStatus = (message, type = "") => {
    status.textContent = message;
    status.className = "status " + type;
  };

  const addText = (parent, tag, value, className = "") => {
    const node = document.createElement(tag);
    if (className) node.className = className;
    node.textContent = value;
    parent.appendChild(node);
    return node;
  };

  function renderCodes(codes) {
    result.replaceChildren();
    result.style.display = "block";
    if (!codes.length) {
      addText(result, "p", "No QR code was detected in this image. | لم يتم العثور على رمز QR في الصورة.");
      return;
    }
    addText(result, "h3", "Decoded content — review before acting | المحتوى المقروء — راجعه قبل اتخاذ أي إجراء");
    codes.slice(0, 10).forEach((code, index) => {
      const card = document.createElement("div");
      card.className = "item";
      addText(card, "strong", "QR " + (index + 1));
      addText(card, "p", code.rawValue, "safe-meta");
      if (/^https?:\/\//i.test(code.rawValue)) {
        const analyze = document.createElement("button");
        analyze.type = "button";
        analyze.className = "primary";
        analyze.textContent = "Send text to SafeLink for analysis | أرسل النص إلى SafeLink للفحص";
        analyze.addEventListener("click", () => {
          const target = document.getElementById("safeLinkUrl");
          const analyzeButton = document.getElementById("safeLinkAnalyze");
          if (!target || !analyzeButton) {
            setStatus("SafeLink panel is unavailable. | لوحة SafeLink غير متاحة.", "error");
            return;
          }
          target.value = code.rawValue;
          target.scrollIntoView({ behavior: "smooth", block: "center" });
          analyzeButton.click();
        });
        card.appendChild(analyze);
      } else {
        addText(card, "p", "This QR content is not an HTTP/HTTPS URL. Do not treat it as trusted. | هذا المحتوى ليس رابط HTTP/HTTPS؛ لا تفترض أنه موثوق.", "safe-meta");
      }
      result.appendChild(card);
    });
    addText(result, "p", "QR decoding does not establish that the destination or content is safe. Never open an unexpected link or share credentials. | قراءة الرمز لا تثبت سلامة الوجهة أو المحتوى. لا تفتح رابطاً غير متوقع ولا تشارك بيانات الدخول.", "safe-meta");
  }

  async function readImageDimensions(file) {
    const header = new Uint8Array(await file.slice(0, Math.min(file.size, 1024 * 1024)).arrayBuffer());
    const ascii = (start, length) => String.fromCharCode(...header.subarray(start, start + length));
    const u24le = offset => header[offset] | (header[offset + 1] << 8) | (header[offset + 2] << 16);

    // PNG: dimensions are in the fixed IHDR header.
    if (header.length >= 24 &&
        header[0] === 0x89 && ascii(1, 3) === "PNG" &&
        ascii(12, 4) === "IHDR") {
      const view = new DataView(header.buffer, header.byteOffset, header.byteLength);
      return { width: view.getUint32(16, false), height: view.getUint32(20, false) };
    }

    // WebP: parse the dimensions from VP8X, VP8L, or lossy VP8 frame headers.
    if (header.length >= 30 && ascii(0, 4) === "RIFF" && ascii(8, 4) === "WEBP") {
      const chunk = ascii(12, 4);
      if (chunk === "VP8X") return { width: u24le(24) + 1, height: u24le(27) + 1 };
      if (chunk === "VP8L" && header[20] === 0x2f) {
        const b1 = header[21], b2 = header[22], b3 = header[23], b4 = header[24];
        return {
          width: 1 + (((b2 & 0x3f) << 8) | b1),
          height: 1 + (((b4 & 0x0f) << 10) | (b3 << 2) | ((b2 & 0xc0) >> 6))
        };
      }
      if (chunk === "VP8 " && header[23] === 0x9d && header[24] === 0x01 && header[25] === 0x2a) {
        return {
          width: (header[26] | (header[27] << 8)) & 0x3fff,
          height: (header[28] | (header[29] << 8)) & 0x3fff
        };
      }
    }

    // JPEG: walk marker segments without decoding pixels.
    if (header.length >= 4 && header[0] === 0xff && header[1] === 0xd8) {
      const sof = new Set([0xc0, 0xc1, 0xc2, 0xc3, 0xc5, 0xc6, 0xc7, 0xc9, 0xca, 0xcb, 0xcd, 0xce, 0xcf]);
      let offset = 2;
      while (offset + 4 <= header.length) {
        if (header[offset] !== 0xff) { offset++; continue; }
        while (header[offset] === 0xff) offset++;
        const marker = header[offset++];
        if (marker === 0xd9 || marker === 0xda) break;
        if (marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) continue;
        if (offset + 2 > header.length) break;
        const segmentLength = (header[offset] << 8) | header[offset + 1];
        if (segmentLength < 2 || offset + segmentLength > header.length) break;
        if (sof.has(marker) && segmentLength >= 7) {
          return {
            height: (header[offset + 3] << 8) | header[offset + 4],
            width: (header[offset + 5] << 8) | header[offset + 6]
          };
        }
        offset += segmentLength;
      }
    }

    throw new Error("Could not safely read image dimensions from this JPEG, PNG, or WebP file. | تعذر التحقق الآمن من أبعاد ملف JPEG أو PNG أو WebP.");
  }

  fileInput.addEventListener("change", async () => {
    result.replaceChildren();
    result.style.display = "none";
    const file = fileInput.files && fileInput.files[0];
    if (!file) return;
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      setStatus("Choose a JPEG, PNG, or WebP image. | اختر صورة بصيغة JPEG أو PNG أو WebP.", "error");
      fileInput.value = "";
      return;
    }
    if (file.size > 8 * 1024 * 1024) {
      setStatus("Image exceeds the 8 MB limit. | حجم الصورة يتجاوز 8 ميجابايت.", "error");
      fileInput.value = "";
      return;
    }
    if (!("BarcodeDetector" in window) || !("createImageBitmap" in window)) {
      setStatus("This browser does not support local QR decoding in this prototype. Use a supported Chromium-based browser. | هذا المتصفح لا يدعم قراءة QR محلياً في هذه النسخة. استخدم متصفحاً متوافقاً مبنياً على Chromium.", "error");
      fileInput.value = "";
      return;
    }

    setStatus("Reading QR code locally in this browser... | جارٍ قراءة رمز QR محلياً في المتصفح...", "loading");
    let bitmap;
    try {
      const dimensions = await readImageDimensions(file);
      if (!Number.isSafeInteger(dimensions.width) || !Number.isSafeInteger(dimensions.height) ||
          dimensions.width < 1 || dimensions.height < 1 ||
          dimensions.width * dimensions.height > 20000000) {
        throw new Error("Image dimensions exceed the 20-megapixel safety limit or are invalid. | أبعاد الصورة غير صالحة أو تتجاوز حد الأمان البالغ 20 ميجابكسل.");
      }
      bitmap = await createImageBitmap(file);
      if (bitmap.width !== dimensions.width || bitmap.height !== dimensions.height) {
        throw new Error("Image dimensions changed during decoding; processing was stopped. | تغيرت أبعاد الصورة أثناء فك الترميز؛ تم إيقاف المعالجة.");
      }
      const detector = new BarcodeDetector({ formats: ["qr_code"] });
      const codes = await detector.detect(bitmap);
      renderCodes(codes);
      setStatus(codes.length ? "QR decoded. No destination was opened. | تمت قراءة الرمز ولم يتم فتح أي وجهة." : "No QR code found. | لم يتم العثور على رمز QR.", codes.length ? "success" : "");
    } catch (error) {
      setStatus(error.message || "Could not decode this image. | تعذرت قراءة هذه الصورة.", "error");
    } finally {
      if (bitmap) bitmap.close();
      fileInput.value = "";
    }
  });
})();
