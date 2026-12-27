"use strict";
(function attach(root, factory) {
  const dependencies = typeof module === "object" && module.exports
    ? {
        safeLink: require("./safelink-analyzer.js"),
        qr: require("./qr-shield.js"),
        document: require("../../shared/document-verification/engine.js")
      }
    : {
        safeLink: root.VIRIFIXOSafeLinkAnalyzer,
        qr: root.VIRIFIXOQrShield,
        document: root.VIRIFIXODocumentVerification
      };
  const api = factory(dependencies);
  if (typeof module === "object" && module.exports) module.exports = api;
  if (root) root.VIRIFIXOEngineRegistry = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function createRegistry(deps) {
  const NOT_TESTED = Object.freeze({
    status: "NOT_TESTED",
    summary: "No detector is connected; this check was not performed.",
    evidence: {}
  });

  function entry(id, engine, status, summary, evidence, limitations) {
    return { id, engine, status, summary, evidence: evidence || {}, limitations: limitations || [] };
  }

  function runSafeLink(url) {
    if (!url) return entry("safe_link", "VIRIFIXO local SafeLink", "NOT_TESTED", "No URL was supplied.", {}, []);
    if (!deps.safeLink || typeof deps.safeLink.analyze !== "function") {
      return entry("safe_link", "VIRIFIXO local SafeLink", "ERROR", "SafeLink analyzer is unavailable.", {}, []);
    }
    try {
      const result = deps.safeLink.analyze(url);
      const status = result.verdict === "HIGH_RISK" ? "HIGH_RISK_INDICATORS"
        : result.verdict === "REVIEW" ? "REVIEW_REQUIRED" : "NO_OBVIOUS_FLAGS";
      return entry("safe_link", "VIRIFIXO local SafeLink", status, result.message,
        { hostname: result.hostname, indicatorScore: result.score, flags: result.flags },
        result.limitations || []);
    } catch (error) {
      return entry("safe_link", "VIRIFIXO local SafeLink", "ERROR", error.message || "URL could not be analyzed.", {}, []);
    }
  }

  function runQr(payload) {
    if (typeof payload !== "string" || !payload.trim()) {
      return entry("qr_shield", "VIRIFIXO local QR Shield", "NOT_TESTED", "No decoded QR payload was supplied.", {}, []);
    }
    if (!deps.qr || typeof deps.qr.analyzePayload !== "function") {
      return entry("qr_shield", "VIRIFIXO local QR Shield", "ERROR", "QR analyzer is unavailable.", {}, []);
    }
    try {
      const result = deps.qr.analyzePayload(payload);
      const status = ["BLOCK", "HIGH_RISK"].includes(result.verdict) ? "HIGH_RISK_INDICATORS"
        : ["CAUTION"].includes(result.verdict) ? "REVIEW_REQUIRED"
        : result.verdict === "REVIEW" ? "INCONCLUSIVE" : "NO_OBVIOUS_FLAGS";
      return entry("qr_shield", "VIRIFIXO local QR Shield", status,
        "Local QR payload indicators only; no destination was opened.",
        { type: result.type || "UNKNOWN", verdict: result.verdict || "UNKNOWN", host: result.host || null, indicators: result.indicators || [] },
        ["No DNS, reputation, malware, certificate, or page-content check was performed."]);
    } catch (error) {
      return entry("qr_shield", "VIRIFIXO local QR Shield", "ERROR", error.message || "QR payload could not be analyzed.", {}, []);
    }
  }

  function runDocument(documentInput) {
    if (!documentInput) return entry("document_verification", "VIRIFIXO Document Verification", "NOT_TESTED", "No document review input was supplied.", {}, []);
    if (!deps.document || typeof deps.document.buildReport !== "function") {
      return entry("document_verification", "VIRIFIXO Document Verification", "ERROR", "Document verification engine is unavailable.", {}, []);
    }
    try {
      const report = deps.document.buildReport(documentInput);
      return entry("document_verification", "VIRIFIXO Document Verification", report.outcome,
        report.nextAction, { checks: report.checks }, report.limitations || []);
    } catch (error) {
      return entry("document_verification", "VIRIFIXO Document Verification", "ERROR", error.message || "Document review failed.", {}, []);
    }
  }

  function buildReport(input = {}) {
    const checks = [
      runSafeLink(input.url),
      runQr(input.qrPayload),
      runDocument(input.document),
      entry("ai_media_detection", "AI media detector", NOT_TESTED.status, NOT_TESTED.summary, NOT_TESTED.evidence,
        ["No image or video AI-generation/manipulation model is connected."]),
      entry("malware_scan", "Malware scanner", NOT_TESTED.status, NOT_TESTED.summary, NOT_TESTED.evidence,
        ["No antivirus or malware-scanning engine is connected."]),
      entry("c2pa_provenance", "C2PA provenance validator", NOT_TESTED.status, NOT_TESTED.summary, NOT_TESTED.evidence,
        ["No C2PA manifest or signature validation was performed."])
    ];
    return {
      schemaVersion: "1.0",
      product: "VIRIFIXO",
      generatedAt: new Date().toISOString(),
      outcome: checks.some(item => item.status === "HIGH_RISK_INDICATORS" || item.status === "ACTION_REQUIRED")
        ? "REVIEW_REQUIRED" : checks.some(item => item.status === "ERROR") ? "INCOMPLETE" : "PARTIAL_REVIEW",
      checks,
      limitations: [
        "A result applies only to the exact input and checks listed in this report.",
        "No obvious indicators is not proof that a link, file, or media item is safe or authentic.",
        "AI detection, malware scanning, and C2PA validation remain NOT_TESTED until real engines are connected and validated."
      ]
    };
  }

  return Object.freeze({ buildReport, runSafeLink, runQr, runDocument });
});
