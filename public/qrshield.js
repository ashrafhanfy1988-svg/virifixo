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

  fileInput.addEventListener("change", async () => {
    result.replaceChildren();
    result.style.display = "none";
    const file = fileInput.files && fileInput.files[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setStatus("Choose an image file. | اختر ملف صورة.", "error");
      return;
    }
    if (file.size > 8 * 1024 * 1024) {
      setStatus("Image exceeds the 8 MB limit. | حجم الصورة يتجاوز 8 ميجابايت.", "error");
      fileInput.value = "";
      return;
    }
    if (!("BarcodeDetector" in window) || !("createImageBitmap" in window)) {
      setStatus("This browser does not support local QR decoding in this prototype. Use a supported Chromium-based browser. | هذا المتصفح لا يدعم قراءة QR محلياً في هذه النسخة. استخدم متصفحاً متوافقاً مبنياً على Chromium.", "error");
      return;
    }

    setStatus("Reading QR code locally in this browser... | جارٍ قراءة رمز QR محلياً في المتصفح...", "loading");
    let bitmap;
    try {
      bitmap = await createImageBitmap(file);
      if (bitmap.width * bitmap.height > 20000000) {
        throw new Error("Image dimensions exceed the 20-megapixel safety limit. | أبعاد الصورة تتجاوز حد الأمان البالغ 20 ميجابكسل.");
      }
      const detector = new BarcodeDetector({ formats: ["qr_code"] });
      const codes = await detector.detect(bitmap);
      renderCodes(codes);
      setStatus(codes.length ? "QR decoded. No destination was opened. | تمت قراءة الرمز ولم يتم فتح أي وجهة." : "No QR code found. | لم يتم العثور على رمز QR.", codes.length ? "success" : "");
    } catch (error) {
      setStatus(error.message || "Could not decode this image. | تعذرت قراءة هذه الصورة.", "error");
    } finally {
      if (bitmap) bitmap.close();
    }
  });
})();
