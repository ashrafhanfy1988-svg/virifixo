"use strict";

const $ = id => document.getElementById(id);
const SUPPORTED_IMAGE_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);

function setVisible(element, visible) {
  element.classList.toggle("is-visible", Boolean(visible));
}

function isVisible(element) {
  return element.classList.contains("is-visible");
}
// Staging must fail closed: it never inherits the production API endpoint.
const IS_STAGING = window.VIRIFIXO_CONFIG?.ENVIRONMENT === "staging";
const CONFIGURED_API_BASE = window.VIRIFIXO_CONFIG?.API_BASE;
const API_BASE = IS_STAGING
  ? (typeof CONFIGURED_API_BASE === "string" ? CONFIGURED_API_BASE.trim() : "")
  : (CONFIGURED_API_BASE || "https://virifixo-1.onrender.com");

function getVerificationEndpoint() {
  if (typeof API_BASE !== "string" || !API_BASE.trim()) return null;
  try {
    const endpoint = new URL(API_BASE.trim());
    if (
      endpoint.protocol !== "https:" ||
      !endpoint.hostname ||
      endpoint.username ||
      endpoint.password ||
      endpoint.search ||
      endpoint.hash ||
      (IS_STAGING && endpoint.hostname.toLowerCase() === "virifixo-1.onrender.com")
    ) return null;
    return endpoint.href.replace(/\/$/, "") + "/api/verify";
  } catch {
    return null;
  }
}

let currentFileURL = null;
let youtubeReportCreatedAt = null;
let youtubeReportExpiryTimer = null;
let standaloneReportWindow = null;
const YOUTUBE_REPORT_MAX_AGE_MS = 30 * 24 * 60 * 60 * 1000;
let selectedImageFile = null;
let selectedImageDimensions = null;
let imageExifData = null;
let imageAnalysisToken = 0;
let extractedFrames = [];
let extractedFrameTimes = [];
let frameExtractionToken = 0;

function status(message, type = "") {
  const el = $("status");
  el.textContent = message;
  el.className = "status " + type;
}

function bytes(size) {
  if (size < 1024) return size + " Bytes";
  if (size < 1048576) return (size / 1024).toFixed(2) + " KB";
  return (size / 1048576).toFixed(2) + " MB";
}

// Decode only common/numeric entities without parsing untrusted HTML.
function decodeHtmlEntities(value) {
  let text = value == null ? "" : String(value);
  const named = {amp:"&",lt:"<",gt:">",quot:'"',apos:"'",nbsp:" "};
  for (let i = 0; i < 3; i++) {
    const decoded = text.replace(/&(#x[0-9a-f]{1,6}|#[0-9]{1,7}|amp|lt|gt|quot|apos|nbsp);/gi, (entity, code) => {
      if (code[0] !== "#") return named[code.toLowerCase()] ?? entity;
      const hex = code[1]?.toLowerCase() === "x";
      const number = Number.parseInt(code.slice(hex ? 2 : 1), hex ? 16 : 10);
      if (!Number.isInteger(number) || number < 0 || number > 0x10ffff ||
          (number >= 0xd800 && number <= 0xdfff)) return "\\uFFFD";
      return String.fromCodePoint(number);
    });
    if (decoded === text) break;
    text = decoded;
  }
  return text;
}

function displayValue(value) {
  if (value && typeof value === "object" &&
      Object.prototype.hasOwnProperty.call(value, "value")) {
    if (value.value == null || value.value === "") {
      if (value.status === "fetch_failed") return "Source data could not be retrieved | تعذر جلب البيانات من المصدر";
      if (value.status === "unavailable") return "Not publicly available | غير متاح علنياً";
      return "Not available | غير متوفر";
    }
    value = value.value;
  }

  if (value == null || value === "") return "Not available | غير متوفر";

  if (Array.isArray(value)) return value.join("، ");

  return decodeHtmlEntities(value);
}

function expireYoutubeReportIfNeeded() {
  if (!youtubeReportCreatedAt ||
      Date.now() - youtubeReportCreatedAt < YOUTUBE_REPORT_MAX_AGE_MS) {
    return false;
  }

  setVisible($("result"), false);
  $("report").replaceChildren();
  $("channelHeader").replaceChildren();
  $("reportTime").textContent = "";
  youtubeReportCreatedAt = null;
  if (youtubeReportExpiryTimer !== null) {
    clearTimeout(youtubeReportExpiryTimer);
    youtubeReportExpiryTimer = null;
  }
  return true;
}

function safeThumbnailUrl(value) {
  if (typeof value !== "string" || !value.trim()) return null;
  try {
    const url = new URL(value);
    const host = url.hostname.toLowerCase();
    const trustedHost = new Set([
      "i.ytimg.com",
      "yt3.ggpht.com",
      "yt3.googleusercontent.com"
    ]).has(host);
    if (url.protocol !== "https:" || !trustedHost || url.username || url.password || url.port) return null;
    return url.href;
  } catch {
    return null;
  }
}

function report(title, data, thumbnailUrl) {
  if (youtubeReportExpiryTimer !== null) clearTimeout(youtubeReportExpiryTimer);
  youtubeReportCreatedAt = Date.now();
  youtubeReportExpiryTimer = setTimeout(() => {
    expireYoutubeReportIfNeeded();
    youtubeReportExpiryTimer = null;
  }, YOUTUBE_REPORT_MAX_AGE_MS);
  setVisible($("result"), true);
  $("report").replaceChildren();

  const heading = document.createElement("h3");
  heading.textContent = title;

  const header = $("channelHeader");
  header.replaceChildren();

  const safeThumbnail = safeThumbnailUrl(thumbnailUrl);
  if (safeThumbnail) {
    const image = document.createElement("img");
    image.src = safeThumbnail;
    image.alt = "Channel or video thumbnail | صورة القناة أو الفيديو";
    image.referrerPolicy = "no-referrer";
    image.onerror = () => image.remove();
    header.appendChild(image);
  }

  header.appendChild(heading);

  Object.entries(data).forEach(([key, value]) => {
    const item = document.createElement("div");
    item.className = "item";

    const strong = document.createElement("strong");
    strong.textContent = key + ": ";

    const span = document.createElement("span");
    span.textContent = displayValue(value);

    item.append(strong, span);
    $("report").appendChild(item);
  });

  $("reportTime").textContent =
    "Report date | تاريخ التقرير: " + new Date().toLocaleString("en-GB");

  $("result").scrollIntoView({behavior:"smooth"});
}

// Open a clean, standalone view of the completed YouTube report.
function openVerificationReport() {
  const reportSection = $("result");
  if (expireYoutubeReportIfNeeded() || !isVisible(reportSection)) return;

  if (standaloneReportWindow && !standaloneReportWindow.closed) {
    standaloneReportWindow.close();
  }
  const previewWindow = window.open("", "_blank");
  if (!previewWindow) {
    status("Allow pop-ups to open the report in a new tab. | يرجى السماح بالنوافذ المنبثقة لفتح التقرير في علامة تبويب جديدة.", "error");
    return;
  }

  previewWindow.opener = null;
  standaloneReportWindow = previewWindow;
  previewWindow.document.open();
  previewWindow.document.write(`<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="script-src 'none'; object-src 'none'; base-uri 'none'; form-action 'none'">
<title>VIRIFIXO Verification Report</title>
<style>
  body{margin:0;padding:24px;background:#f4f7fb;color:#172033;font:15px/1.7 Arial,Tahoma,sans-serif}
  main{max-width:900px;margin:0 auto;background:#fff;padding:28px;border:1px solid #d9e1ec;border-radius:12px}
  h2,h3{color:#174b85}
  .item{padding:10px 12px;margin:8px 0;background:#f5f7fa;border:1px solid #e0e6ef;border-left:3px solid #3185f5;border-radius:7px;overflow-wrap:anywhere;white-space:pre-wrap}
  .item strong{color:#174b85}
  .warning{margin-top:18px;padding:13px;background:#fff5d8;border:1px solid #e5d39c;border-radius:8px;color:#705400}
  .muted{color:#586579}
  .channel-header{display:flex;align-items:center;gap:14px;margin-bottom:18px}
  .channel-header img{width:76px;height:76px;object-fit:cover;border-radius:50%}
</style>
</head>
<body><main id="standaloneReport"></main></body>
</html>`);
  previewWindow.document.close();
  const clone = previewWindow.document.importNode(reportSection, true);
  clone.querySelectorAll(".no-print").forEach(element => element.remove());
  const standaloneRoot = previewWindow.document.getElementById("standaloneReport");
  standaloneRoot.appendChild(clone);

  // The standalone view follows the same 30-day maximum display period.
  const reportExpiresAt = youtubeReportCreatedAt + YOUTUBE_REPORT_MAX_AGE_MS;
  const expireStandaloneReport = () => {
    if (Date.now() < reportExpiresAt) return;
    standaloneRoot.replaceChildren();
    const expiredMessage = previewWindow.document.createElement("p");
    expiredMessage.textContent = "This YouTube report has expired and is no longer displayed. | انتهت صلاحية تقرير YouTube ولم يعد معروضاً.";
    standaloneRoot.appendChild(expiredMessage);
    previewWindow.clearInterval(expirationTimer);
  };
  const expirationTimer = previewWindow.setInterval(expireStandaloneReport, 60 * 1000);
  previewWindow.addEventListener("pagehide", () => previewWindow.clearInterval(expirationTimer), {once:true});
  expireStandaloneReport();
  previewWindow.focus();
}

$("viewReport").addEventListener("click", openVerificationReport);


function renderCyberShieldSignals(containerId, input, options = {}) {
  const container = $(containerId);
  if (!container) return;
  container.replaceChildren();

  const analyzer = window.VIRIFIXOCyberShieldSignals;
  const heading = document.createElement("h3");
  heading.textContent = "CyberShield · Local trust signals | مؤشرات الثقة المحلية";
  container.appendChild(heading);

  if (!analyzer || typeof analyzer.analyze !== "function") {
    const unavailable = document.createElement("p");
    unavailable.textContent = "Local indicator analysis is unavailable. | التحليل المحلي للمؤشرات غير متاح.";
    container.appendChild(unavailable);
    container.classList.add("is-visible");
    return;
  }

  const assessment = analyzer.analyze(input, options);
  const summary = document.createElement("p");
  const assessmentLabels = {
    review_recommended: "Potential indicators require review; this is not a confirmed detection. | توجد مؤشرات أولية تستحق المراجعة، وليست كشفاً مؤكداً.",
    known_indicator_match: "An exact match was found in a supplied indicator record; validate its source and freshness. | وُجد تطابق دقيق مع سجل مؤشر مُدخل؛ تحقق من المصدر وحداثته.",
    no_high_confidence_indicator: "No high-confidence indicator was identified in this limited local check. This does not mean the content is safe. | لم يظهر مؤشر عالي الثقة في هذا الفحص المحلي المحدود، ولا يعني ذلك أن المحتوى آمن."
  };
  summary.textContent = assessmentLabels[assessment.assessment] || "Preliminary local review | مراجعة محلية أولية";
  container.appendChild(summary);

  const confidence = document.createElement("p");
  confidence.textContent = "Confidence: " + String(assessment.confidence || "not established") +
    " · Confirmed detection: NO | مستوى الثقة: " + String(assessment.confidence || "غير مثبت") +
    " · كشف مؤكد: لا";
  container.appendChild(confidence);

  const list = document.createElement("ul");
  for (const finding of assessment.findings || []) {
    const item = document.createElement("li");
    const levelLabels = {
      preliminary_signal: "PRELIMINARY / مؤشر أولي",
      suspicious_pattern: "SUSPICIOUS / نمط مشتبه به",
      known_ioc_match: "KNOWN INDICATOR MATCH / تطابق مؤشر معروف"
    };
    const evidenceLabel = finding.evidenceId ? String(finding.evidenceId) + " · " : "";
    const triggerLabel = finding.triggerCategory ? " · Rule: " + String(finding.triggerCategory) : "";
    item.textContent = evidenceLabel + "[" + (levelLabels[finding.level] || "REVIEW / مراجعة") + "] " +
      String(finding.message || finding.code || "Indicator") + triggerLabel;
    list.appendChild(item);
  }
  if (!list.children.length) {
    const item = document.createElement("li");
    item.textContent = "No matching text or URL pattern was found. This is not a safety guarantee. | لم يتم العثور على نمط مطابق في النص أو الرابط، وهذا لا يضمن السلامة.";
    list.appendChild(item);
  }
  container.appendChild(list);

  for (const context of assessment.recognizedContext || []) {
    const note = document.createElement("p");
    note.textContent = "Recognized domain context only: " + String(context.host || "") +
      ". This does not certify the message or requested action. | نطاق معروف ضمن قائمة مرجعية فقط؛ ولا يثبت سلامة الرسالة أو الإجراء المطلوب.";
    container.appendChild(note);
  }

  const limitation = document.createElement("p");
  limitation.className = "muted";
  limitation.textContent = "Text and URL patterns only. No device inspection, spyware scan, QR image decoding, link opening, or network lookup. No Pegasus or zero-click detection. | تحليل نصوص وأنماط روابط فقط؛ دون فحص الجهاز أو مسح برامج التجسس أو قراءة صورة QR أو فتح الروابط أو الاستعلام عبر الشبكة. لا يكشف Pegasus أو هجمات Zero-click.";
  container.appendChild(limitation);
  container.classList.add("is-visible");
}

function getSafeLinkEndpoint() {
  const verificationEndpoint = getVerificationEndpoint();
  return verificationEndpoint
    ? verificationEndpoint.replace(/\/api\/verify$/, "/api/safelink/analyze")
    : null;
}

function renderSafeLinkResult(data) {
  const result = $("safeLinkResult");
  const summary = $("safeLinkSummary");
  const flags = $("safeLinkFlags");
  const limitations = $("safeLinkLimitations");
  flags.replaceChildren();
  limitations.replaceChildren();

  const verdictLabels = {
    HIGH_RISK: "High risk indicators | مؤشرات خطورة مرتفعة",
    CAUTION: "Caution required | يتطلب الحذر",
    NO_KNOWN_INDICATORS: "No known indicators in limited checks | لم تظهر مؤشرات ضمن الفحص المحدود"
  };
  const heading = document.createElement("h3");
  heading.textContent = verdictLabels[data.verdict] || "Preliminary analysis | تحليل أولي";
  result.appendChild(heading);

  const score = document.createElement("p");
  score.textContent = "Heuristic indicator score (not a probability): " + String(data.score ?? "—") + "/100";
  result.appendChild(score);

  const riskBand = document.createElement("p");
  const riskBandLabels = {
    HIGH_RISK: "Risk band: High (40–100 points) — multiple or significant indicators; pause and verify independently. | مستوى المخاطر: مرتفع (40–100 نقطة) — مؤشرات متعددة أو مهمة؛ توقف وتحقق من مصدر مستقل.",
    CAUTION: "Risk band: Caution (15–39 points) — review the listed indicators before proceeding. | مستوى المخاطر: يتطلب الحذر (15–39 نقطة) — راجع المؤشرات قبل المتابعة.",
    NO_KNOWN_INDICATORS: "Risk band: 0–14 points — no known indicators in this limited check; this is not a safety guarantee. | مستوى المخاطر: 0–14 نقطة — لم تظهر مؤشرات معروفة ضمن هذا الفحص المحدود، ولا يعني ذلك ضمان السلامة."
  };
  riskBand.textContent = riskBandLabels[data.verdict] || "Risk band: Preliminary | مستوى المخاطر: أولي";
  result.appendChild(riskBand);

  const host = document.createElement("p");
  host.textContent = "Host: " + String(data.hostname || "—");
  result.appendChild(host);

  const message = document.createElement("p");
  message.textContent = String(data.message || "");
  result.appendChild(message);

  for (const flag of Array.isArray(data.flags) ? data.flags : []) {
    const item = document.createElement("li");
    const severityLabels = {
      high: "HIGH / مرتفع",
      medium: "MEDIUM / متوسط",
      low: "LOW / منخفض"
    };
    const severity = severityLabels[String(flag.severity || "").toLowerCase()] || "REVIEW / مراجعة";
    item.textContent = "[" + severity + "] " + String(flag.code || "INDICATOR") + " — " + String(flag.detail || "");
    flags.appendChild(item);
  }
  if (!flags.children.length) {
    const item = document.createElement("li");
    item.textContent = "No heuristic indicators were identified in this limited check. This is not a safety guarantee. | لم تُحدد مؤشرات وفق الفحص المحدود، وهذا لا يضمن سلامة الرابط.";
    flags.appendChild(item);
  }

  for (const note of Array.isArray(data.limitations) ? data.limitations : []) {
    const item = document.createElement("li");
    item.textContent = String(note);
    limitations.appendChild(item);
  }
  summary.textContent = "Redirect status: " + String(data.redirectStatus || "NOT_CHECKED") +
    " · Reputation status: " + String(data.reputationStatus || "NOT_CONNECTED");
  result.classList.add("is-visible");
}

$("safeLinkAnalyze").addEventListener("click", async () => {
  const input = $("safeLinkUrl").value.trim();
  const button = $("safeLinkAnalyze");
  const statusElement = $("safeLinkStatus");
  const result = $("safeLinkResult");
  result.classList.remove("is-visible");

  if (!input) {
    statusElement.textContent = "Enter a URL to analyze. | أدخل رابطاً لفحصه.";
    statusElement.className = "status error";
    return;
  }

  renderCyberShieldSignals("safeLinkCyberShield", input);

  const endpoint = getSafeLinkEndpoint();
  if (!endpoint) {
    statusElement.textContent = IS_STAGING
      ? "Staging API is not configured with a separate HTTPS endpoint. No request was sent. | لم يتم إعداد عنوان HTTPS مستقل لواجهة Staging، ولم يُرسل أي طلب."
      : "The analysis API endpoint is invalid. No request was sent. | عنوان واجهة التحليل غير صالح، ولم يُرسل أي طلب.";
    statusElement.className = "status error";
    return;
  }

  const privacy = window.VIRIFIXOSafeLinkPrivacy;
  if (!privacy || typeof privacy.redactSensitiveUrl !== "function") {
    statusElement.textContent = "Privacy protection is unavailable. No request was sent. | حماية الخصوصية غير متاحة؛ لم يتم إرسال أي طلب.";
    statusElement.className = "status error";
    return;
  }
  const sanitizedInput = privacy.redactSensitiveUrl(input);
  if (!sanitizedInput.ok || !sanitizedInput.url) {
    statusElement.textContent = "The URL could not be safely prepared. No request was sent. | تعذر تجهيز الرابط بأمان؛ لم يتم إرسال أي طلب.";
    statusElement.className = "status error";
    return;
  }

  button.disabled = true;
  statusElement.textContent = sanitizedInput.redacted
    ? "Sensitive URL values will be redacted before transmission. | سيتم إخفاء القيم الحساسة قبل إرسال الرابط."
    : "Analyzing URL structure... | جارٍ تحليل بنية الرابط...";
  statusElement.className = "status loading";
  try {
    const response = await fetch(endpoint, {
      method: "POST",
      headers: {"Content-Type":"application/json"},
      body: JSON.stringify({url: sanitizedInput.url}),
      signal: AbortSignal.timeout(15000)
    });
    let data;
    try { data = await response.json(); }
    catch { throw new Error("Invalid analysis server response (HTTP " + response.status + "). | استجابة خادم التحليل غير صالحة."); }
    if (!response.ok || data.ok !== true) {
      throw new Error(data.error || ("Analysis server returned status " + response.status + "."));
    }
    renderSafeLinkResult(data);
    statusElement.textContent = "Preliminary analysis completed. Do not treat this result as proof that a link is safe. | اكتمل التحليل الأولي. لا تعتبر النتيجة دليلاً على سلامة الرابط.";
    statusElement.className = "status success";
  } catch (error) {
    statusElement.textContent = error.name === "TimeoutError"
      ? "The analysis request timed out. Please try again. | انتهت مهلة الطلب. حاول مرة أخرى."
      : (error.message || "Unable to analyze this URL. | تعذر تحليل الرابط.");
    statusElement.className = "status error";
  } finally {
    button.disabled = false;
  }
});



// QR image decoding is isolated in a local-only helper; no upload or network call is made.
let decodedQrPayloads = [];
let qrImageScanToken = 0;
const detectedQrSelector = $("qrShieldDetectedCode");
const qrImageInput = $("qrShieldImage");
const qrImageScanButton = $("qrShieldScanImage");

qrImageInput.addEventListener("change", () => {
  qrImageScanToken++;
  decodedQrPayloads = [];
  detectedQrSelector.replaceChildren();
  detectedQrSelector.hidden = true;
  $("qrShieldResult").classList.remove("is-visible");
  $("qrShieldStatus").textContent = "Image selection changed. Start a new local scan. | تم تغيير الصورة؛ ابدأ قراءة محلية جديدة.";
  $("qrShieldStatus").className = "status";
  qrImageScanButton.disabled = false;
});

detectedQrSelector.addEventListener("change", () => {
  const index = Number(detectedQrSelector.value);
  if (!Number.isInteger(index) || index < 0 || index >= decodedQrPayloads.length) return;
  $("qrShieldPayload").value = decodedQrPayloads[index];
  $("qrShieldAnalyze").click();
  $("qrShieldStatus").textContent = "Selected QR code reviewed locally. No data was sent. | تمت مراجعة رمز QR المحدد محلياً ولم يتم إرسال أي بيانات.";
  $("qrShieldStatus").className = "status success";
});

qrImageScanButton.addEventListener("click", async () => {
  const scanToken = ++qrImageScanToken;
  const file = qrImageInput.files?.[0];
  const statusElement = $("qrShieldStatus");
  const resultPanel = $("qrShieldResult");
  decodedQrPayloads = [];
  detectedQrSelector.replaceChildren();
  detectedQrSelector.hidden = true;
  resultPanel.classList.remove("is-visible");

  if (!file) {
    statusElement.textContent = "Select a QR image first. | اختر صورة QR أولاً.";
    statusElement.className = "status error";
    return;
  }

  qrImageScanButton.disabled = true;
  statusElement.textContent = "Decoding QR image locally... | جارٍ قراءة صورة QR محلياً...";
  statusElement.className = "status loading";
  try {
    const decoder = window.VIRIFIXOQrImage;
    if (!decoder || typeof decoder.decodeQrImageFile !== "function") {
      statusElement.textContent = "Local QR image decoder is unavailable. Paste decoded text below. | قارئ صور QR المحلي غير متاح؛ الصق النص المقروء أدناه.";
      statusElement.className = "status error";
      return;
    }
    const result = await decoder.decodeQrImageFile(file, window);
    if (scanToken !== qrImageScanToken) return;

    if (!result.ok) {
      const messages = {
        UNSUPPORTED_TYPE:"Choose a JPEG, PNG, or WebP image. | اختر صورة JPEG أو PNG أو WebP.",
        INVALID_SIZE:"Choose a non-empty image no larger than 10 MB. | اختر صورة غير فارغة ولا يتجاوز حجمها 10 ميجابايت.",
        IMAGE_DIMENSIONS_TOO_LARGE:"Image dimensions exceed the local decoding limit. Choose a smaller image. | أبعاد الصورة تتجاوز حد القراءة المحلية؛ اختر صورة أصغر.",
        UNSUPPORTED_BROWSER:"This browser does not support local QR image decoding. Paste decoded text below. | هذا المتصفح لا يدعم قراءة صور QR محلياً؛ الصق النص المقروء أدناه.",
        DECODE_FAILED:"The browser could not decode this image. Try a clearer QR image or paste decoded text. | تعذرت قراءة الصورة؛ جرّب صورة أوضح أو الصق النص المقروء."
      };
      statusElement.textContent = messages[result.error] || messages.DECODE_FAILED;
      statusElement.className = "status error";
      return;
    }

    decodedQrPayloads = result.payloads;
    decodedQrPayloads.forEach((value, index) => {
      const option = document.createElement("option");
      option.value = String(index);
      option.textContent = "QR code " + (index + 1) + " | رمز QR " + (index + 1);
      detectedQrSelector.appendChild(option);
    });
    detectedQrSelector.hidden = decodedQrPayloads.length < 2;

    if (!decodedQrPayloads.length) {
      statusElement.textContent = result.oversizedCount
        ? "QR content exceeds the 4096-character review limit. | محتوى QR يتجاوز حد المراجعة البالغ 4096 حرفاً."
        : "No readable QR code was found in this image. | لم يتم العثور على رمز QR قابل للقراءة في الصورة.";
      statusElement.className = "status error";
      return;
    }

    detectedQrSelector.value = "0";
    $("qrShieldPayload").value = decodedQrPayloads[0];
    $("qrShieldAnalyze").click();
    const extra = result.oversizedCount ? " Oversized codes were skipped. | تم تجاهل الرموز التي تجاوزت الحد." : "";
    const capped = result.truncated ? " Only the first 20 distinct codes are available. | يتاح أول 20 رمزاً مختلفاً فقط." : "";
    const multiple = decodedQrPayloads.length > 1 ? " Choose each detected code from the list to review it separately. | اختر كل رمز من القائمة لمراجعته على حدة." : "";
    statusElement.textContent = "Decoded " + decodedQrPayloads.length + " QR code(s) locally. The image was not uploaded." + multiple + extra + capped + " | تمت قراءة " + decodedQrPayloads.length + " رمز QR محلياً ولم يتم رفع الصورة.";
    statusElement.className = "status success";
  } catch {
    if (scanToken !== qrImageScanToken) return;
    statusElement.textContent = "The browser could not decode this image. Try a clearer QR image or paste decoded text. | تعذرت قراءة الصورة؛ جرّب صورة أوضح أو الصق النص المقروء.";
    statusElement.className = "status error";
  } finally {
    if (scanToken === qrImageScanToken) qrImageScanButton.disabled = false;
  }
});

// QR Shield reviews pasted payload text locally in this browser.
$("qrShieldAnalyze").addEventListener("click", () => {
  const payload = $("qrShieldPayload").value;
  renderCyberShieldSignals("qrShieldCyberShield", payload, { inputType: "qr_payload" });
  const result = window.VIRIFIXOQrShield?.analyzePayload(payload);
  const statusElement = $("qrShieldStatus");
  const resultPanel = $("qrShieldResult");
  const verdict = $("qrShieldVerdict");
  const host = $("qrShieldHost");
  const indicators = $("qrShieldIndicators");

  indicators.replaceChildren();
  if (!result) {
    statusElement.textContent = "QR Shield module is unavailable. | وحدة QR Shield غير متاحة.";
    statusElement.className = "status error";
    resultPanel.classList.remove("is-visible");
    return;
  }
  if (!result.ok) {
    statusElement.textContent = result.indicators.join(" ");
    statusElement.className = "status error";
    resultPanel.classList.remove("is-visible");
    return;
  }

  const labels = {
    SENSITIVE:"Sensitive content | محتوى حساس",
    HIGH_RISK:"High-risk indicator | مؤشر خطورة مرتفع",
    BLOCK:"Blocked destination or scheme | وجهة أو مخطط محظور",
    CAUTION:"Caution required | يتطلب الحذر",
    REVIEW:"Manual review required | يتطلب مراجعة يدوية"
  };
  verdict.textContent = labels[result.verdict] || "Preliminary QR review | مراجعة أولية";
  host.textContent = result.host ? "Detected host | المضيف: " + result.host : "Payload type | نوع المحتوى: " + result.type;
  for (const note of result.indicators) {
    const item = document.createElement("li");
    item.textContent = note;
    indicators.appendChild(item);
  }
  if (result.sensitive) {
    const sensitivityNote = document.createElement("li");
    sensitivityNote.textContent = "Data handling: sensitive content detected. Keep this QR payload private; secret values are not displayed. | معالجة البيانات: تم اكتشاف محتوى حساس. احتفظ بمحتوى QR خاصاً؛ لا يتم عرض قيم الأسرار.";
    indicators.appendChild(sensitivityNote);
  }
  resultPanel.classList.add("is-visible");
  statusElement.textContent = "Local QR payload review completed. No data was sent. | اكتملت مراجعة محتوى QR محلياً ولم يتم إرسال أي بيانات.";
  statusElement.className = "status success";
});

// فحص روابط YouTube
$("verify").addEventListener("click", async () => {
  const channel = $("channel").value.trim();
  const video = $("video").value.trim();

  if (!$("policyConsent").checked) {
    status("Please review and accept the Privacy Policy and Terms of Use before checking YouTube. | يرجى قراءة سياسة الخصوصية وشروط الاستخدام والموافقة قبل فحص YouTube.", "error");
    return;
  }

  if ((!channel && !video) || (channel && video)) {
    status("Enter one channel URL or one video URL only. | أدخل رابط قناة أو فيديو واحداً فقط.", "error");
    return;
  }

  let target = channel || video;

  // Accept links with or without an explicit HTTPS scheme.
  if (!/^[a-zA-Z][a-zA-Z\d+.-]*:/.test(target)) {
    target = "https://" + target;
  }

  try {
    const url = new URL(target);
    const host = url.hostname.toLowerCase().replace(/^www\./, "");

    if (
      url.protocol !== "https:" ||
      url.username ||
      url.password ||
      url.port ||
      !["youtube.com", "m.youtube.com", "youtu.be"].includes(host)
    ) {
      throw new Error("This is not a valid YouTube URL. | الرابط ليس رابط YouTube صالحاً.");
    }

    target = url.toString();
  } catch (error) {
    status(error.message || "Invalid URL | الرابط غير صالح.", "error");
    return;
  }

  const verificationEndpoint = getVerificationEndpoint();
  if (!verificationEndpoint) {
    status(
      IS_STAGING
        ? "Staging API is not configured with a separate HTTPS endpoint. No request was sent. | لم يتم إعداد عنوان HTTPS مستقل لواجهة Staging، ولم يُرسل أي طلب."
        : "The verification API endpoint is invalid. No request was sent. | عنوان واجهة الفحص غير صالح، ولم يُرسل أي طلب.",
      "error"
    );
    return;
  }

  const button = $("verify");
  button.disabled = true;

  status("Connecting to VIRIFIXO server... | جارٍ الاتصال بخادم VIRIFIXO...", "loading");

  try {
    const response = await fetch(verificationEndpoint, {
      method: "POST",
      headers: {"Content-Type":"application/json"},
      body: JSON.stringify({
        type: channel ? "channel" : "video",
        url: target
      }),
      signal: AbortSignal.timeout(25000)
    });

    let data;
    try {
      data = await response.json();
    } catch {
      throw new Error("Invalid VIRIFIXO server response (HTTP | استجابة خادم VIRIFIXO غير صالحة (HTTP " + response.status + ").");
    }

    if (!response.ok || data.ok === false) {
      throw new Error(data.error || ("Verification server returned status | خادم الفحص أعاد الحالة: " + response.status));
    }

    const stats = data.statistics || data.stats || {};

    // Read both the current API shape (statistics.<field>.value)
    // and legacy flat fields without assuming either one is present.
    const firstAvailable = (...values) => {
      for (const value of values) {
        if (value === undefined || value === null || value === "") continue;
        if (typeof value === "object" &&
            !Array.isArray(value) &&
            Object.prototype.hasOwnProperty.call(value, "value")) {
          return value;
        }
        return value;
      }
      return null;
    };

    const sourceValue = firstAvailable(
      data.source,
      data.sources,
      data.provider
    );

    report("YouTube Verification Results | نتائج فحص YouTube", {
      "Check Type": channel ? "Channel | قناة" : "Video | فيديو",
      "URL | الرابط": target,
      "Title | العنوان": firstAvailable(data.title, data.channelTitle),
      "Channel Name | اسم القناة": firstAvailable(data.channelTitle, data.authorName, data.title),
      "Channel ID | معرف القناة": data.channelId,
      "Video ID | معرف الفيديو": data.videoId,
      "Channel Creation Date | تاريخ إنشاء القناة": channel
        ? firstAvailable(stats.joinedDate, stats.createdAt, data.joinedDate)
        : null,
      "Publication Date | تاريخ النشر": channel ? null
        : firstAvailable(stats.publishDate, stats.publishedAt, data.publishedAt, data.publishDate),
      "Subscriber Count | عدد المشتركين": channel
        ? firstAvailable(stats.subscribers, stats.subscriberCount, data.subscriberCount)
        : null,
      "Video Count | عدد الفيديوهات": channel
        ? firstAvailable(stats.videoCount, stats.videos, data.videoCount)
        : null,
      "Total Channel Views | إجمالي مشاهدات القناة": channel
        ? firstAvailable(stats.totalViews, stats.viewCount, data.viewCount)
        : null,
      "Video Views | مشاهدات الفيديو": channel ? null
        : firstAvailable(stats.views, stats.viewCount, data.viewCount),
      "Video Duration (YouTube ISO 8601) | مدة الفيديو (تنسيق YouTube)": channel ? null
        : firstAvailable(stats.duration, data.duration),
      "Likes | الإعجابات": channel ? null
        : firstAvailable(stats.likes, stats.likeCount, data.likeCount),
      "Comments | التعليقات": channel ? null
        : firstAvailable(stats.comments, stats.commentCount, data.commentCount),
      "Description | الوصف": data.description,
      "Data Source | المصدر": sourceValue,
      "Note | ملاحظة": data.note
    }, data.thumbnailUrl);

    status("Verification request completed. Review the values returned by YouTube; some fields may be unavailable. | اكتمل طلب الفحص. راجع القيم التي أعادها YouTube، فقد لا تتوفر بعض الحقول.", "success");

  } catch (error) {
    const message =
      error.name === "TimeoutError" || error.name === "AbortError"
        ? "VIRIFIXO server connection timed out after 25 seconds. Check the Render service. | انتهت مهلة الاتصال بخادم VIRIFIXO بعد 25 ثانية. تحقق من تشغيل خدمة Render."
        : error.message;
    status("Verification failed | تعذر الفحص: " + message, "error");
  } finally {
    button.disabled = false;
  }
});

// تحليل الملفات المحلية
$("file").addEventListener("change", async event => {
  const file = event.target.files[0];
  if (!file) return;

  // Clear the previous selection first so an invalid/new file cannot leave stale
  // previews, metadata, or an active object URL behind.
  frameExtractionToken++;
  imageAnalysisToken++;
  const captureButton = $("captureFrames");
  captureButton.disabled = false;
  captureButton.textContent = "Extract Frames | استخراج الإطارات";
  if (currentFileURL) URL.revokeObjectURL(currentFileURL);
  currentFileURL = null;
  const imagePreview = $("imagePreview");
  const videoPreview = $("videoPreview");
  imagePreview.onload = null;
  imagePreview.onerror = null;
  imagePreview.removeAttribute("src");
  setVisible(imagePreview, false);
  videoPreview.onloadedmetadata = null;
  videoPreview.onerror = null;
  videoPreview.pause();
  videoPreview.removeAttribute("src");
  videoPreview.load();
  setVisible(videoPreview, false);
  selectedImageFile = null;
  selectedImageDimensions = null;
  imageExifData = null;
  extractedFrames = [];
  extractedFrameTimes = [];
  setVisible($("videoResult"), false);
  $("videoReportFields").replaceChildren();
  $("videoReportFrames").replaceChildren();
  $("frames").replaceChildren();
  $("frameSection").classList.add("hidden");
  setVisible($("imageResult"), false);
  $("imageReportPreview").replaceChildren();
  $("imageReportFields").replaceChildren();
  $("analyzeImage").disabled = true;
  $("exifInfo").textContent = "No file selected for analysis. | لا يوجد ملف صالح للتحليل.";

  // The file input accept attribute is only a picker hint; enforce the same
  // explicit raster-image allowlist in JavaScript (notably excluding SVG).
  const isImage = SUPPORTED_IMAGE_TYPES.has(String(file.type || "").toLowerCase());
  const isVideo = file.type.startsWith("video/");

  if (!isImage && !isVideo) {
    $("fileInfo").textContent = "Unsupported file type. | نوع الملف غير مدعوم.";
    return;
  }

  if (file.size > 500 * 1024 * 1024) {
    $("fileInfo").textContent = "File size exceeds 500 MB. | حجم الملف يتجاوز 500 MB.";
    $("exifInfo").textContent = "No file selected for analysis. | لا يوجد ملف صالح للتحليل.";
    $("frameSection").classList.add("hidden");
    return;
  }

  const fileURL = URL.createObjectURL(file);
  currentFileURL = fileURL;
  extractedFrames = [];
  extractedFrameTimes = [];
  setVisible($("videoResult"), false);
  $("videoReportFields").replaceChildren();
  $("videoReportFrames").replaceChildren();
  selectedImageFile = isImage ? file : null;
  setVisible($("imageResult"), false);
  $("imageReportPreview").replaceChildren();
  $("imageReportFields").replaceChildren();
  $("analyzeImage").disabled = !isImage;
  $("analyzeImage").textContent = isImage ? "🔬 Analyze Image Now | تحليل الصورة الآن" : "Select an image to enable analysis | اختر صورة لتفعيل التحليل";

  $("frameSection").classList.toggle("hidden", !isVideo);

  $("fileInfo").textContent =
    "File name | اسم الملف: " + file.name +
    "\nType | النوع: " + file.type +
    "\nSize | الحجم: " + bytes(file.size) +
    "\nLast modified | تاريخ التعديل: " + new Date(file.lastModified).toLocaleString("en-GB");

  setVisible($("imagePreview"), false);
  setVisible($("videoPreview"), false);

  if (isImage) {
    $("fileInfo").textContent += "\nImage dimensions pending | الأبعاد: جارٍ قراءة أبعاد الصورة...";
    $("imagePreview").onload = () => {
      if (currentFileURL !== fileURL) return;
      const width = $("imagePreview").naturalWidth;
      const height = $("imagePreview").naturalHeight;
      if (!width || !height) {
        $("fileInfo").textContent += "\nImage dimensions unavailable | تعذر قراءة أبعاد الصورة.";
        return;
      }
      selectedImageDimensions = { width, height };
      $("fileInfo").textContent = $("fileInfo").textContent.replace(
        "Image dimensions pending | الأبعاد: جارٍ قراءة أبعاد الصورة...",
        "Image dimensions | أبعاد الصورة: " + $("imagePreview").naturalWidth + " × " + $("imagePreview").naturalHeight + " px | بكسل"
      );
    };
    $("imagePreview").onerror = () => {
      if (currentFileURL !== fileURL) return;
      $("fileInfo").textContent += "\nImage preview failed. The file may be damaged or unsupported. | تعذرت معاينة الصورة؛ قد يكون الملف تالفاً أو غير مدعوم.";
      $("analyzeImage").disabled = true;
    };
    $("imagePreview").src = fileURL;
    setVisible($("imagePreview"), true);
    $("exifInfo").textContent = "Click Analyze Image to inspect metadata. | اضغط «تحليل الصورة» لبدء فحص البيانات الوصفية.";
  }

  if (isVideo) {
    const video = $("videoPreview");
    video.onloadedmetadata = () => {
      if (currentFileURL !== fileURL) return;
      if (!Number.isFinite(video.duration) || video.duration <= 0 || !video.videoWidth || !video.videoHeight) {
        $("fileInfo").textContent += "\nVideo metadata is invalid or unavailable. | بيانات الفيديو غير صالحة أو غير متاحة.";
        return;
      }
      $("fileInfo").textContent +=
        "\nDuration | مدة الفيديو: " + video.duration.toFixed(2) + " sec | ثانية" +
        "\nWidth | العرض: " + video.videoWidth +
        "\nHeight | الارتفاع: " + video.videoHeight;
    };
    video.onerror = () => {
      if (currentFileURL !== fileURL) return;
      $("fileInfo").textContent += "\nVideo preview failed. The file may be damaged or unsupported. | تعذرت معاينة الفيديو؛ قد يكون الملف تالفاً أو غير مدعوم.";
    };
    video.src = fileURL;
    setVisible(video, true);

    $("exifInfo").textContent =
      "Video selected. Image EXIF metadata does not apply to this file. | تم اختيار فيديو. بيانات EXIF الخاصة بالصور غير متاحة لهذا الملف.";
  }
});

// تحليل EXIF
async function analyzeExif(file, analysisToken, fileURL) {
  const output = $("exifInfo");
  const selectionIsCurrent = () =>
    analysisToken === imageAnalysisToken && selectedImageFile === file && currentFileURL === fileURL;
  output.textContent = "Analyzing metadata... | جارٍ تحليل البيانات الوصفية...";

  try {
    if (!window.ExifReader) {
      throw new Error("مكتبة EXIF غير متاحة.");
    }

    const tags = await ExifReader.load(file, {expanded:true, includeOffsets:true, length:"auto"});
    if (!selectionIsCurrent()) return false;
    const data = tags.exif || {};
    const gps = tags.gps || {};

    const fields = {
      "Image Description | وصف الصورة": data.ImageDescription,
      "Camera Manufacturer | الشركة المصنعة": data.Make,
      "Camera Model | طراز الكاميرا": data.Model,
      "Capture Date (DateTimeOriginal) | تاريخ الالتقاط الأصلي": data.DateTimeOriginal,
      "Date Created | تاريخ الإنشاء": data.DateTime,
      "Digitized Date | تاريخ الرقمنة": data.DateTimeDigitized,
      "Software | البرنامج المستخدم": data.Software,
      "Focal Length | البعد البؤري": data.FocalLength,
      "Aperture | فتحة العدسة": data.FNumber,
      "Shutter Speed | سرعة الغالق": data.ExposureTime,
      "ISO": data.ISOSpeedRatings,
      "Latitude | خط العرض": gps.Latitude,
      "Longitude | خط الطول": gps.Longitude
    };
    imageExifData = {};
    Object.entries(fields).forEach(([key, value]) => {
      imageExifData[key] = value == null ? null :
        (typeof value === "object" ? (value.description || value.value || JSON.stringify(value)) : String(value));
    });
    output.replaceChildren();

    let found = false;

    Object.entries(fields).forEach(([key, value]) => {
      if (value === undefined || value === null) return;

      found = true;

      const item = document.createElement("div");
      item.className = "item";

      const strong = document.createElement("strong");
      strong.textContent = key + ": ";

      const span = document.createElement("span");
      span.textContent = typeof value === "object"
        ? JSON.stringify(value)
        : String(value);

      item.append(strong, span);
      output.appendChild(item);
    });

    if (!found) {
      output.textContent = "No EXIF metadata found. The image may not contain metadata or it may have been removed. | لم يتم العثور على بيانات EXIF. قد تكون الصورة قد فقدت بياناتها الوصفية أو لم تتضمنها أصلاً.";
      imageExifData = {};
    }
    return true;

  } catch (error) {
    if (selectionIsCurrent()) {
      output.textContent = "EXIF analysis failed | تعذر تحليل EXIF: " + error.message;
    }
    return false;
  }
}

// إنشاء تقرير مستقل للصورة بعد اكتمال قراءة بيانات EXIF.
function buildImageVerificationReport(file, fileURL) {
  if (!file || selectedImageFile !== file || currentFileURL !== fileURL || !fileURL) return false;
  const result = $("imageResult"), preview = $("imageReportPreview"), fields = $("imageReportFields");
  preview.replaceChildren();
  fields.replaceChildren();
  const image = document.createElement("img");
  image.className = "image-report-preview";
  image.src = fileURL;
  image.alt = "Selected image | الصورة المحددة";
  preview.appendChild(image);

  const exif = imageExifData || {};
  const exifFound = Object.values(exif).some(value => value !== null && value !== "");
  const reportData = {
    "File Name | اسم الملف": file.name,
    "File Type | نوع الملف": file.type || "Not available | غير متوفر",
    "File Size | حجم الملف": bytes(file.size),
    "Last Modified (file system) | تاريخ تعديل الملف": new Date(file.lastModified).toLocaleString("en-GB"),
    "Image Dimensions | أبعاد الصورة": selectedImageDimensions ? selectedImageDimensions.width + " × " + selectedImageDimensions.height + " px" : "Not available | غير متوفر",
    "EXIF Analysis | نتيجة تحليل EXIF": exifFound ? "Metadata fields found | تم العثور على بيانات وصفية" : "No readable EXIF metadata found | لم يتم العثور على بيانات EXIF قابلة للقراءة"
  };
  Object.entries(reportData).concat(Object.entries(exif)).forEach(([key, value]) => {
    const item = document.createElement("div"); item.className = "item";
    const strong = document.createElement("strong"); strong.textContent = key + ": ";
    const span = document.createElement("span");
    span.textContent = value == null || value === "" ? "Not available | غير متوفر" : String(value);
    item.append(strong, span); fields.appendChild(item);
  });
  $("imageReportTime").textContent = "Report generated | تاريخ إنشاء التقرير: " + new Date().toLocaleString("en-GB");
  setVisible(result, true);
  return true;
}

// زر بدء تحليل الصورة يدوياً
$("analyzeImage").addEventListener("click", async () => {
  if (!selectedImageFile) {
    $("exifInfo").textContent = "Select an image to enable analysis. | اختر صورة لتفعيل التحليل."; 
    return;
  }

  const button = $("analyzeImage");
  const file = selectedImageFile;
  const fileURL = currentFileURL;
  const analysisToken = ++imageAnalysisToken;
  button.disabled = true;
  button.textContent = "Analyzing image... | جارٍ تحليل الصورة...";

  try {
    const ok = await analyzeExif(file, analysisToken, fileURL);
    if (analysisToken !== imageAnalysisToken || selectedImageFile !== file || currentFileURL !== fileURL) return;
    if (ok) {
      buildImageVerificationReport(file, fileURL);
      $("exifInfo").scrollIntoView({behavior:"smooth", block:"nearest"});
      button.textContent = "Analyze Again | إعادة تحليل الصورة";
    } else {
      button.textContent = "Try Again | إعادة المحاولة";
    }
  } finally {
    if (analysisToken === imageAnalysisToken && selectedImageFile === file && currentFileURL === fileURL) {
      button.disabled = false;
    }
  }
});

// استخراج إطارات الفيديو
$("captureFrames").addEventListener("click", async () => {
  const video = $("videoPreview");
  const fileURL = currentFileURL;

  if (!fileURL || !video.src || !Number.isFinite(video.duration) ||
      video.duration <= 0 || !video.videoWidth || !video.videoHeight ||
      video.readyState < HTMLMediaElement.HAVE_CURRENT_DATA) {
    $("fileInfo").textContent = "Select a valid, loaded video first. | اختر فيديو صالحاً واكتمل تحميله أولاً.";
    return;
  }

  const button = $("captureFrames");
  const extractionToken = ++frameExtractionToken;
  button.disabled = true;
  button.textContent = "Extracting frames... | جارٍ استخراج الإطارات...";

  const canvas = document.createElement("canvas");
  // Bound both dimensions: portrait videos must not create very tall canvases.
  const maxDimension = 480;
  const ratio = Math.min(
    1,
    maxDimension / video.videoWidth,
    maxDimension / video.videoHeight
  );
  canvas.width = Math.max(1, Math.round(video.videoWidth * ratio));
  canvas.height = Math.max(1, Math.round(video.videoHeight * ratio));
  const context = canvas.getContext("2d");
  const originalTime = video.currentTime;

  $("frames").replaceChildren();
  extractedFrames = [];
  extractedFrameTimes = [];
  setVisible($("videoResult"), false);
  $("videoReportFields").replaceChildren();
  $("videoReportFrames").replaceChildren();

  const selectionIsCurrent = () =>
    extractionToken === frameExtractionToken && currentFileURL === fileURL;

  try {
    if (!context) throw new Error("Canvas is unavailable. | لوحة الرسم غير متاحة.");

    for (let i = 1; i <= 5; i++) {
      if (!selectionIsCurrent()) throw new Error("Video selection changed. | تم تغيير الفيديو المحدد.");
      const time = Math.min(video.duration * 0.99, Math.max(0, video.duration * i / 6));

      await new Promise((resolve, reject) => {
        let settled = false;
        const cleanup = () => {
          clearTimeout(timeout);
          video.removeEventListener("seeked", done);
          video.removeEventListener("error", failed);
        };
        const finish = error => {
          if (settled) return;
          settled = true;
          cleanup();
          if (error) reject(error);
          else resolve();
        };
        const done = () => finish();
        const failed = () => finish(new Error("Could not read a video frame. | تعذر قراءة إطار الفيديو."));
        const timeout = setTimeout(
          () => finish(new Error("Frame extraction timed out. | انتهت مهلة استخراج الإطار.")),
          10000
        );

        video.addEventListener("seeked", done);
        video.addEventListener("error", failed);
        try {
          video.currentTime = time;
          if (Math.abs(video.currentTime - time) < 0.01 && !video.seeking) finish();
        } catch (error) {
          finish(error);
        }
      });

      if (!selectionIsCurrent()) throw new Error("Video selection changed. | تم تغيير الفيديو المحدد.");
      if (video.readyState < HTMLMediaElement.HAVE_CURRENT_DATA ||
          video.videoWidth <= 0 || video.videoHeight <= 0) {
        throw new Error("Video frame is unavailable. | إطار الفيديو غير متاح.");
      }

      context.drawImage(video, 0, 0, canvas.width, canvas.height);
      const image = canvas.toDataURL("image/jpeg", 0.85);
      if (!image.startsWith("data:image/jpeg")) {
        throw new Error("Could not encode video frame. | تعذر ترميز إطار الفيديو.");
      }
      extractedFrames.push(image);
      extractedFrameTimes.push(time);

      const card = document.createElement("div");
      card.className = "frame-card";
      const img = document.createElement("img");
      img.src = image;
      img.alt = "Video frame | إطار فيديو " + i;
      const label = document.createElement("small");
      label.textContent = "Frame " + i + " | الإطار " + i + " · " + time.toFixed(2) + " sec | ثانية";
      card.append(img, label);
      $("frames").appendChild(card);
    }

    if (selectionIsCurrent()) {
      $("fileInfo").textContent = "Five frames extracted successfully. | اكتمل استخراج 5 إطارات.";
      buildVideoVerificationReport(fileURL);
    }
  } catch (error) {
    if (selectionIsCurrent()) {
      extractedFrames = [];
      extractedFrameTimes = [];
      setVisible($("videoResult"), false);
      $("videoReportFields").replaceChildren();
      $("videoReportFrames").replaceChildren();
      $("frames").replaceChildren();
      $("fileInfo").textContent = "Frame extraction failed | تعذر استخراج الإطارات: " + error.message;
    }
  } finally {
    if (selectionIsCurrent()) {
      try {
        if (Number.isFinite(originalTime) && Math.abs(video.currentTime - originalTime) > 0.01) {
          video.currentTime = originalTime;
        }
      } catch (_) {
        // The extraction result is independent of restoring playback position.
      }
      button.disabled = false;
      button.textContent = "Extract Frames | استخراج الإطارات";
    }
  }
});

// Build a local video report only from the currently selected video and its completed frame set.
function buildVideoVerificationReport(fileURL) {
  const file = $("file").files?.[0];
  const video = $("videoPreview");
  if (!file || currentFileURL !== fileURL || !file.type.startsWith("video/") ||
      extractedFrames.length !== 5 || extractedFrameTimes.length !== 5 ||
      !Number.isFinite(video.duration) || video.duration <= 0) return false;

  const fields = $("videoReportFields");
  const frameContainer = $("videoReportFrames");
  fields.replaceChildren();
  frameContainer.replaceChildren();
  const reportData = {
    "File Name | اسم الملف": file.name,
    "File Type | نوع الملف": file.type || "Not available | غير متوفر",
    "File Size | حجم الملف": bytes(file.size),
    "Last Modified (file system) | تاريخ تعديل الملف": new Date(file.lastModified).toLocaleString("en-GB"),
    "Video Duration | مدة الفيديو": video.duration.toFixed(2) + " sec | ثانية",
    "Video Dimensions | أبعاد الفيديو": video.videoWidth + " × " + video.videoHeight + " px",
    "Sample Frames | الإطارات المستخرجة": String(extractedFrames.length)
  };
  Object.entries(reportData).forEach(([key, value]) => {
    const item = document.createElement("div"); item.className = "item";
    const strong = document.createElement("strong"); strong.textContent = key + ": ";
    const span = document.createElement("span"); span.textContent = String(value);
    item.append(strong, span); fields.appendChild(item);
  });
  extractedFrames.forEach((source, index) => {
    const card = document.createElement("div"); card.className = "frame-card";
    const image = document.createElement("img");
    image.src = source;
    image.alt = "Video report frame " + (index + 1);
    const label = document.createElement("small");
    label.textContent = "Frame " + (index + 1) + " | الإطار " + (index + 1) + " · " + extractedFrameTimes[index].toFixed(2) + " sec | ثانية";
    card.append(image, label);
    frameContainer.appendChild(card);
  });
  $("videoReportTime").textContent = "Report generated | تاريخ إنشاء التقرير: " + new Date().toLocaleString("en-GB");
  setVisible($("videoResult"), true);
  return true;
}

// Print only the completed local video report. Save as PDF is provided by the browser print dialog.
function printVideoVerificationReport() {
  if (!isVisible($("videoResult"))) return;
  document.body.classList.add("print-video-report");
  window.addEventListener("afterprint", () => document.body.classList.remove("print-video-report"), {once:true});
  window.print();
  setTimeout(() => document.body.classList.remove("print-video-report"), 1500);
}
$("printVideoReport").addEventListener("click", printVideoVerificationReport);
$("saveVideoPdf").addEventListener("click", printVideoVerificationReport);

// طباعة تقرير الصورة أو فتح نافذة الطباعة لحفظه بصيغة PDF.
function printImageVerificationReport() {
  if (!isVisible($("imageResult"))) return;
  document.body.classList.add("print-image-report");
  window.addEventListener("afterprint", () => document.body.classList.remove("print-image-report"), {once:true});
  window.print();
  setTimeout(() => document.body.classList.remove("print-image-report"), 1500);
}
$("printImageReport").addEventListener("click", printImageVerificationReport);
$("saveImagePdf").addEventListener("click", printImageVerificationReport);



// بدء فحص جديد
$("reset").addEventListener("click", () => {
  if (standaloneReportWindow && !standaloneReportWindow.closed) {
    standaloneReportWindow.close();
  }
  standaloneReportWindow = null;
  youtubeReportCreatedAt = null;
  if (youtubeReportExpiryTimer !== null) {
    clearTimeout(youtubeReportExpiryTimer);
    youtubeReportExpiryTimer = null;
  }
  $("channel").value = "";
  $("video").value = "";
  $("file").value = "";
  imageAnalysisToken++;
  selectedImageFile = null;
  selectedImageDimensions = null;
  imageExifData = null;
  setVisible($("imageResult"), false);
  $("imageReportPreview").replaceChildren();
  $("imageReportFields").replaceChildren();
  $("analyzeImage").disabled = true;
  $("analyzeImage").textContent = "Select an image to enable analysis | اختر صورة لتفعيل التحليل";

  setVisible($("result"), false);
  $("report").replaceChildren();
  $("channelHeader").replaceChildren();

  $("imagePreview").removeAttribute("src");
  setVisible($("imagePreview"), false);

  $("videoPreview").pause();
  $("videoPreview").removeAttribute("src");
  $("videoPreview").load();
  setVisible($("videoPreview"), false);

  $("frameSection").classList.add("hidden");
  $("frames").replaceChildren();
  setVisible($("videoResult"), false);
  $("videoReportFields").replaceChildren();
  $("videoReportFrames").replaceChildren();
  extractedFrames = [];
  extractedFrameTimes = [];
  $("exifInfo").textContent = "Waiting for an image selection. | بانتظار اختيار صورة.";
  $("fileInfo").textContent = "No file selected. | لم يتم اختيار ملف.";

  if (currentFileURL) {
    URL.revokeObjectURL(currentFileURL);
    currentFileURL = null;
  }

  extractedFrames = [];
  status("VIRIFIXO is ready for a new check. | VIRIFIXO جاهز لفحص جديد.");
  window.scrollTo({top:0,behavior:"smooth"});
});

window.addEventListener("pagehide", () => {
  if (currentFileURL) URL.revokeObjectURL(currentFileURL);
  if (standaloneReportWindow && !standaloneReportWindow.closed) {
    standaloneReportWindow.close();
  }
  standaloneReportWindow = null;
});
// Accept a video URL handoff from an approved YouTube integration entry point.
// The link is prefilled only; the user must still review the URL, accept the policies,
// and explicitly start verification. No automatic request is made.
function initializeYoutubeVideoHandoff() {
  const suppliedVideoUrl = new URLSearchParams(window.location.search).get("video");
  if (!suppliedVideoUrl) return;

  try {
    const url = new URL(suppliedVideoUrl);
    const host = url.hostname.toLowerCase().replace(/^www\./, "");
    const isAllowedHost = ["youtube.com", "m.youtube.com", "youtu.be"].includes(host);
    const isVideoPath = host === "youtu.be"
      ? url.pathname.split("/").filter(Boolean).length === 1
      : (url.pathname === "/watch" && Boolean(url.searchParams.get("v"))) ||
        /^\/(shorts|live|embed)\/[^/]+/.test(url.pathname);

    if (url.protocol !== "https:" || !isAllowedHost || !isVideoPath ||
        url.username || url.password || url.port) {
      status("The video link from the integration entry point is not a supported YouTube video URL. Please paste a valid link manually. | الرابط الوارد من مدخل التكامل ليس رابط فيديو YouTube مدعوماً. يرجى لصق رابط صحيح يدوياً.", "error");
      return;
    }

    $("video").value = url.href;
    status("YouTube video link received. Review the link, accept the policies, then press Start Verification. | تم استلام رابط فيديو YouTube. راجع الرابط، ووافق على السياسات، ثم اضغط بدء الفحص.", "success");
    $("workspace").scrollIntoView({behavior:"smooth", block:"start"});
  } catch {
    status("The video link from the integration entry point could not be read. Please paste a valid YouTube link manually. | تعذر قراءة رابط الفيديو الوارد. يرجى لصق رابط YouTube صحيح يدوياً.", "error");
  }
}
initializeYoutubeVideoHandoff();

// عرض تاريخ اليوم حسب توقيت السعودية دون إعادة نشر الموقع أو إجراء طلبات شبكة.
function updateSiteToday() {
  expireYoutubeReportIfNeeded();
  const dateElement = document.getElementById("siteToday");
  if (!dateElement) return;
  const today = new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "Asia/Riyadh"
  }).format(new Date());
  dateElement.textContent = "Date | التاريخ: " + today;
}
updateSiteToday();
setInterval(updateSiteToday, 60000);
