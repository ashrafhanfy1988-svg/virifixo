"use strict";

(function attachCyberShieldSignals(root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  if (root) root.VIRIFIXOCyberShieldSignals = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function createSignals() {
  const OFFICIAL_MESSAGING_HOSTS = {
    whatsapp: ["whatsapp.com", "whatsapp.net", "wa.me"],
    telegram: ["telegram.org", "telegram.me", "t.me"],
    signal: ["signal.org", "signal.me"]
  };
  const DEVICE_LINK_TERMS = /(?:link|linking|pair|pairing|connect|connecting|add)\s+(?:(?:this|the|your)\s+)?(?:device|desktop|web|computer|session|account)|(?:scan|scanning)\s+(?:(?:this|the|your)\s+)?(?:qr|qr\s+code)|ربط\s+(?:الجهاز|الأجهزة|الحساب)|اقتران\s+(?:الجهاز|الأجهزة)|امسح\s+(?:رمز\s+)?(?:qr|الاستجابة\s+السريعة)/i;
  const URGENT_ACCOUNT_TERMS = /(?:verification\s+code|one[- ]time\s+code|otp|session\s+expired|account\s+will\s+be\s+blocked|verify\s+within\s+\d+|security\s+alert|رمز\s+التحقق|رمز\s+لمرة\s+واحدة|ستنتهي\s+صلاحية\s+الحساب|سيتم\s+إيقاف\s+الحساب)/i;
  const SPYWARE_LURE_TERMS = /(?:phone|device|mobile)\s+(?:security\s+)?(?:update|cleaner|antivirus)|install\s+(?:this\s+)?(?:profile|certificate|configuration|app)|download\s+(?:security\s+)?(?:update|patch)|urgent\s+(?:security\s+)?update|تحديث\s+(?:أمني\s+)?(?:الهاتف|الجهاز)|تثبيت\s+(?:ملف\s+تعريف|ملف\s+إعداد|شهادة|تطبيق)/i;
  const FINANCIAL_THEME = /(?:bank|banking|credit\\s+card|debit\\s+card|account\\s+number|iban|swift|wire\\s+transfer|payment|refund|wallet|otp|one[- ]time\\s+(?:password|code)|البنك|المصرف|رقم\\s+الحساب|بطاقة\\s+(?:الائتمان|الصراف)|تحويل\\s+(?:بنكي|مالي)|المحفظة|رمز\\s+التحقق)/i;
  const FINANCIAL_ACTION = /(?:send|transfer|pay|deposit|confirm|verify|update|unlock|suspend|blocked|refund|claim|share|enter|أرسل|حوّل|حول|ادفع|أودع|أكد|تأكيد|تحقق|تحديث|إيقاف|استرداد|أدخل|شارك)/i;
  const GOVERNMENT_THEME = /(?:government|authority|ministry|tax|customs|traffic|fine|penalty|court|police|immigration|residency|visa|license|وزارة|جهة\\s+حكومية|حكومي|المرور|مخالفة|غرامة|الجمارك|الضرائب|المحكمة|الشرطة|الإقامة|التأشيرة|الرخصة)/i;
  const PERSONAL_DATA = /(?:national\\s+id|identity\\s+number|passport|date\\s+of\\s+birth|personal\\s+details|password|pin\\b|verification\\s+code|otp|رقم\\s+الهوية|الهوية\\s+الوطنية|جواز\\s+السفر|تاريخ\\s+الميلاد|بياناتك\\s+الشخصية|كلمة\\s+المرور|رمز\\s+التحقق)/i;
  const THREAT_PRESSURE = /(?:immediately|within\\s+\\d+\\s+hours?|final\\s+notice|legal\\s+action|account.{0,20}(?:suspend|block)|pay\\s+now|urgent|تنبيه\\s+نهائي|فوراً|فورا|خلال\\s+\\d+\\s+ساعة|إجراء\\s+قانوني|إيقاف\\s+الحساب|سداد\\s+فوري|عاجل)/i;

  function normalizeHost(host) {
    return String(host || "").toLowerCase().replace(/[\u3002\uFF0E\uFF61]/g, ".").replace(/\.$/, "");
  }

  function extractUrls(text) {
    const matches = String(text || "").match(/https?:\/\/[^\s<>"'\u060C\u061B]+/gi) || [];
    return [...new Set(matches.map(value => value.replace(/[),.!?\]}]+$/, "")))].slice(0, 10);
  }

  function parseUrl(value) {
    try {
      const url = new URL(value);
      if (!["http:", "https:"].includes(url.protocol) || url.username || url.password) return null;
      return url;
    } catch {
      return null;
    }
  }

  function messagingBrandForHost(host) {
    for (const [brand, domains] of Object.entries(OFFICIAL_MESSAGING_HOSTS)) {
      if (domains.some(domain => host === domain || host.endsWith("." + domain))) return { brand, officialHost: true };
      if (host.split(".").some(label => label.includes(brand) || label.replace(/[0-9]/g, "") === brand)) {
        return { brand, officialHost: false };
      }
    }
    return null;
  }

  function analyze(input, options = {}) {
    const text = typeof input === "string" ? input.slice(0, 12000) : "";
    const urls = extractUrls(text);
    const findings = [];
    const evidence = [];
    let risk = "no_high_confidence_indicator";

    const add = (code, level, message, detail, triggerCategory = "text_or_url_heuristic") => {
      const evidenceId = "cs-" + String(findings.length + 1).padStart(3, "0");
      findings.push({ evidenceId, code, level, message, detail: detail || null, triggerCategory,
        sourceType: level === "known_ioc_match" ? "caller_supplied_indicator" : "local_pattern_rule" });
      evidence.push({ evidenceId, code, level, triggerCategory,
        sourceType: level === "known_ioc_match" ? "caller_supplied_indicator" : "local_pattern_rule",
        explanation: message, detail: detail || null });
      if (level === "preliminary_signal" || level === "suspicious_pattern" || level === "known_ioc_match") risk = "review_recommended";
      if (level === "known_ioc_match") risk = "known_indicator_match";
    };

    const deviceLink = DEVICE_LINK_TERMS.test(text);
    const qrPairingContext = options.inputType === "qr_payload" && urls.some(raw => {
      const url = parseUrl(raw);
      return url && /(?:^|[\/_-])(?:pair|pairing|link|device|connect|session|web)(?:[\/_-]|$)/i.test(url.pathname);
    });
    const urgent = URGENT_ACCOUNT_TERMS.test(text);
    const spywareLure = SPYWARE_LURE_TERMS.test(text);
    const financialTheme = FINANCIAL_THEME.test(text);
    const financialAction = FINANCIAL_ACTION.test(text);
    const governmentTheme = GOVERNMENT_THEME.test(text);
    const personalDataRequest = PERSONAL_DATA.test(text);
    const threatUrgency = THREAT_PRESSURE.test(text);
    if (financialTheme && (financialAction || urgent || personalDataRequest)) {
      add("financial_credential_or_payment_pressure", "suspicious_pattern",
        "Financial or banking language is combined with an action, urgency, or request for sensitive information. Never share card details, banking credentials, PINs, or one-time codes through an unsolicited message link. | يجمع النص بين سياق مالي أو مصرفي وطلب إجراء أو استعجال أو بيانات حساسة. لا تشارك بيانات البطاقة أو الدخول المصرفي أو الرقم السري أو رمز الاستخدام الواحد عبر رابط في رسالة غير متوقعة.",
        { indicators: ["financial_context", financialAction ? "action_request" : null, urgent ? "verification_or_urgency" : null, personalDataRequest ? "personal_data_request" : null].filter(Boolean) },
        "financial_impersonation_language");
    }
    if (governmentTheme && (threatUrgency || personalDataRequest || urls.length > 0)) {
      add("government_impersonation_pressure", "suspicious_pattern",
        "Government or public-service language is combined with a threat, urgency, personal-data request, or link. This does not prove impersonation; verify through an independently accessed official channel. | يجمع النص بين لغة حكومية أو خدمية وتهديد أو استعجال أو طلب بيانات شخصية أو رابط. لا يثبت ذلك الانتحال؛ تحقق عبر قناة رسمية تصل إليها بصورة مستقلة.",
        { indicators: ["government_or_public_service_theme", threatUrgency ? "threat_or_urgency" : null, personalDataRequest ? "personal_data_request" : null, urls.length ? "link_present" : null].filter(Boolean) },
        "government_impersonation_language");
    }

    if (qrPairingContext && !deviceLink) {
      add("qr_device_pairing_destination", "preliminary_signal",
        "The QR payload URL path contains a device-pairing or session-related term. This is a text-only clue, not proof of account linking or compromise. Verify the QR source and intended action before proceeding. | يحتوي مسار رابط QR على مصطلح متعلق بربط جهاز أو جلسة؛ هذه إشارة نصية وليست دليلاً على ربط الحساب أو اختراقه. تحقق من مصدر الرمز والإجراء المقصود قبل المتابعة.",
        "QR payload URL path heuristic; no link was opened and no account state was inspected.");
    }

    if (deviceLink) {
      add("messaging_device_linking_language", "preliminary_signal",
        "The text refers to linking or pairing a device, or scanning a QR code. This is a common legitimate feature too; verify that the request was initiated inside the genuine messaging app. | يتضمن النص ربط جهاز أو اقترانه أو مسح QR؛ وقد تكون هذه وظيفة مشروعة، لذا تحقق من بدء العملية من داخل تطبيق المراسلة الأصلي.",
        "Text-pattern match only; no account or device state was inspected.");
    }
    if (urgent && deviceLink) {
      add("account_takeover_pressure", "suspicious_pattern",
        "Device-linking language is combined with urgency or a verification-code request. Do not share a one-time code or scan a QR supplied by an unsolicited message. | يجمع النص بين ربط الجهاز والاستعجال أو طلب رمز تحقق؛ لا تشارك رمزاً لمرة واحدة ولا تمسح رمزاً وصلك دون طلب.",
        "Combined language heuristic; not proof of account compromise.");
    }
    if (spywareLure) {
      add("spyware_delivery_lure_language", "preliminary_signal",
        "The text promotes a device update, cleaner, profile, certificate, or app installation. This can be benign, but unsolicited installation prompts deserve independent verification. | يروّج النص لتحديث أو منظف أو ملف تعريف أو شهادة أو تثبيت تطبيق؛ قد يكون مشروعاً، لكن تحقق من مصدر أي طلب تثبيت غير متوقع.",
        "No package, profile, certificate, or device was inspected.");
    }

    for (const raw of urls) {
      const url = parseUrl(raw);
      if (!url) continue;
      const host = normalizeHost(url.hostname);
      const brand = messagingBrandForHost(host);
      if (brand && !brand.officialHost) {
        add("messaging_brand_lookalike_domain", "suspicious_pattern",
          "A messaging-app brand appears in a domain that is not on the built-in official-domain list. Treat the claimed affiliation as unverified and do not sign in through this link. | يظهر اسم تطبيق مراسلة في نطاق غير مدرج ضمن قائمة النطاقات الرسمية المعروفة؛ اعتبر الانتساب غير متحقق منه ولا تسجل الدخول عبر الرابط.",
          { brand: brand.brand, host });
      } else if (brand && brand.officialHost) {
        evidence.push({ code: "recognized_messaging_domain", host, note: "Recognized domain only; this does not prove that the message, account, or requested action is legitimate." });
      }

      if (url.protocol !== "https:") {
        add("messaging_or_device_link_non_https", "suspicious_pattern",
          "A submitted link uses an unencrypted HTTP connection. Do not enter credentials or verification codes. | يستخدم الرابط اتصال HTTP غير مشفر؛ لا تدخل بيانات الدخول أو رموز التحقق.",
          { host });
      }
      if (url.hostname.startsWith("xn--") || host.split(".").some(label => label.startsWith("xn--"))) {
        add("internationalized_domain", "preliminary_signal",
          "The link contains an internationalized (Punycode) domain label. This is not inherently malicious, but the displayed brand may be imitated. | يحتوي الرابط على نطاق دولي مشفر بصيغة Punycode؛ وهذا ليس ضاراً بحد ذاته لكنه قد يستخدم لمحاكاة اسم معروف.",
          { host });
      }
      if (/(?:login|verify|session|pair|link|device|connect|qr)/i.test(url.pathname + url.search) && deviceLink) {
        add("device_linking_url_context", "preliminary_signal",
          "The URL path or parameters reinforce a device-linking or session context. Inspect the destination independently; the URL was not opened. | يعزز مسار الرابط أو معاملاته سياق ربط جهاز أو جلسة؛ افحص الوجهة بشكل مستقل، فلم يتم فتح الرابط.",
          { host });
      }
    }

    const suppliedIocs = Array.isArray(options.knownIndicators) ? options.knownIndicators.slice(0, 500) : [];
    const now = Date.now();
    const maxIndicatorAgeMs = 30 * 24 * 60 * 60 * 1000;
    for (const item of suppliedIocs) {
      if (!item || typeof item.value !== "string" ||
          typeof item.source !== "string" || !item.source.trim() ||
          typeof item.lastVerified !== "string" ||
          !/^\d{4}-\d{2}-\d{2}$/.test(item.lastVerified)) continue;
      const verifiedAt = Date.parse(item.lastVerified + "T00:00:00Z");
      if (!Number.isFinite(verifiedAt) || verifiedAt > now + 24 * 60 * 60 * 1000 ||
          now - verifiedAt > maxIndicatorAgeMs) continue;
      if (item.expiresAt !== undefined) {
        if (typeof item.expiresAt !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(item.expiresAt)) continue;
        const expiresAt = Date.parse(item.expiresAt + "T23:59:59Z");
        if (!Number.isFinite(expiresAt) || expiresAt < now) continue;
      }
      const indicator = normalizeHost(item.value.trim());
      if (!indicator || indicator.length > 253 ||
          !/^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)+$/i.test(indicator)) continue;
      for (const raw of urls) {
        const url = parseUrl(raw);
        if (url && normalizeHost(url.hostname) === indicator) {
          add("curated_threat_intelligence_match", "known_ioc_match",
            "The URL host exactly matches a fresh indicator supplied by a configured threat-intelligence source. Confirm the source's scope, freshness, and confidence before treating this as a confirmed incident. | يطابق مضيف الرابط مؤشراً حديثاً وارداً من مصدر استخبارات تهديدات مهيأ؛ تحقق من نطاق المصدر وحداثته ومستوى ثقته قبل اعتباره حادثة مؤكدة.",
            { host: indicator, source: item.source.trim(), lastVerified: item.lastVerified, expiresAt: item.expiresAt || null, confidence: item.confidence || "unspecified" });
        }
      }
    }

    return {
      schemaVersion: "1.0",
      assessment: risk,
      confidence: findings.some(item => item.level === "known_ioc_match") ? "source_dependent_ioc_match" : findings.length ? "low_heuristic_confidence" : "not_established",
      confirmedDetection: false,
      findings,
      recognizedContext: evidence.filter(item => item.code === "recognized_messaging_domain"),
      evidenceLog: evidence.filter(item => item.evidenceId),
      privacy: { processing: "in_memory_only", inputPersisted: false, networkTransmissionByAnalyzer: false, rawInputIncludedInEvidence: false },
      coverage: {
        input: "pasted text and URL strings only",
        deviceInspection: false,
        appAuthenticityVerification: false,
        QRImageDecoding: false,
        networkRequests: false,
        spywareScan: false,
        zeroClickDetection: false
      },
      limitations: [
        "This module does not inspect a phone, installed applications, operating-system processes, message databases, or device-linking sessions.",
        "It does not detect Pegasus or other spyware, zero-click exploitation, or malware on a device.",
        "A known-indicator match is only as reliable as the configured source, its scope, and its freshness.",
        "No finding does not mean a link, QR code, account, or device is safe."
      ]
    };
  }

  return { analyze, extractUrls, OFFICIAL_MESSAGING_HOSTS };
});
