"use strict";

(() => {
  const byId = id => document.getElementById(id);
  const input = byId("safeLinkUrl");
  const button = byId("safeLinkAnalyze");
  const status = byId("safeLinkStatus");
  const result = byId("safeLinkResult");
  if (!input || !button || !status || !result) return;

  function setStatus(message, type) {
    status.textContent = message;
    status.className = "status " + (type || "");
  }

  function addItem(parent, label, value, extraClass) {
    const item = document.createElement("div");
    item.className = "item " + (extraClass || "");
    const strong = document.createElement("strong");
    strong.textContent = label + ": ";
    const span = document.createElement("span");
    span.textContent = value;
    item.append(strong, span);
    parent.appendChild(item);
  }

  button.addEventListener("click", async () => {
    const url = input.value.trim();
    result.replaceChildren();
    result.style.display = "none";
    if (!url) {
      setStatus("Enter a link to analyze. | أدخل رابطاً للفحص.", "error");
      input.focus();
      return;
    }

    button.disabled = true;
    setStatus("Analyzing URL structure locally on the VIRIFIXO service... | جارٍ تحليل بنية الرابط عبر خدمة VIRIFIXO...", "loading");
    try {
      const response = await fetch("https://virifixo-1.onrender.com/api/safelink/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url }),
        signal: AbortSignal.timeout(15000)
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok || !data.ok) {
        throw new Error(data.error || "SafeLink could not analyze this input. | تعذر تحليل هذا الإدخال.");
      }

      const verdicts = {
        HIGH_RISK: "High risk indicators | مؤشرات خطورة مرتفعة",
        CAUTION: "Caution required | يتطلب الحذر",
        NO_KNOWN_INDICATORS: "No known indicators in limited checks | لم تظهر مؤشرات ضمن الفحص المحدود"
      };
      addItem(result, "Assessment | التقييم", verdicts[data.verdict] || "Unclassified | غير مصنف", data.verdict === "HIGH_RISK" ? "safe-flag" : "");
      addItem(result, "Heuristic score | الدرجة الاستدلالية", String(data.score) + " / 100");
      addItem(result, "Host | النطاق", data.hostname || "Unavailable | غير متاح");
      addItem(result, "Redirects | التحويلات", "Not checked | لم يتم فحصها");
      addItem(result, "External reputation | السمعة الخارجية", "Not connected | غير متصلة");

      if (Array.isArray(data.flags) && data.flags.length) {
        const heading = document.createElement("h3");
        heading.textContent = "Detected indicators | المؤشرات المكتشفة";
        result.appendChild(heading);
        data.flags.forEach(flag => addItem(result, flag.code, flag.detail, "safe-flag"));
      } else {
        addItem(result, "Indicators | المؤشرات", "No indicators detected by the limited local checks. | لم يرصد الفحص المحلي المحدود مؤشرات.");
      }

      const note = document.createElement("p");
      note.className = "muted";
      note.textContent = data.message || "";
      result.appendChild(note);

      const limits = document.createElement("p");
      limits.className = "safe-meta";
      limits.textContent = "Limitations: this check does not open the link, follow redirects, inspect page content, or contact threat-intelligence services. A low score does not prove safety. | القيود: لا يفتح الفحص الرابط ولا يتبع التحويلات ولا يفحص محتوى الصفحة ولا يتصل بخدمات استخبارات التهديدات. الدرجة المنخفضة لا تثبت السلامة.";
      result.appendChild(limits);
      result.style.display = "block";
      setStatus("Analysis completed. Review the indicators and limitations. | اكتمل التحليل؛ راجع المؤشرات والقيود.", "success");
    } catch (error) {
      setStatus(error.message || "SafeLink request failed. | تعذر تنفيذ طلب SafeLink.", "error");
    } finally {
      button.disabled = false;
    }
  });
})();
