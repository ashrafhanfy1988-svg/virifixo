"use strict";
(function (root) {
  function canonical(value) {
    if (value === null || typeof value !== "object") return JSON.stringify(value);
    if (Array.isArray(value)) return "[" + value.map(canonical).join(",") + "]";
    return "{" + Object.keys(value).sort().map(key => JSON.stringify(key) + ":" + canonical(value[key])).join(",") + "}";
  }
  function hex(bytes) {
    return Array.from(new Uint8Array(bytes), byte => byte.toString(16).padStart(2, "0")).join("");
  }
  async function digest(bytes, cryptoApi) {
    const result = await cryptoApi.subtle.digest("SHA-256", bytes);
    return hex(result);
  }
  function randomCaseId(cryptoApi) {
    const bytes = new Uint8Array(12);
    cryptoApi.getRandomValues(bytes);
    return "VF-" + hex(bytes).toUpperCase();
  }
  async function createPassport(input, cryptoApi, now) {
    cryptoApi = cryptoApi || (root && root.crypto);
    now = now || new Date();
    if (!cryptoApi || !cryptoApi.subtle || typeof cryptoApi.getRandomValues !== "function") {
      throw new Error("Secure local cryptography is unavailable in this app environment.");
    }
    const file = input && input.file;
    if (!file || typeof file.arrayBuffer !== "function") throw new Error("Choose a media file before creating an Evidence Passport.");
    const fileBytes = await file.arrayBuffer();
    const fileHash = await digest(fileBytes, cryptoApi);
    const createdAt = now.toISOString();
    const caseId = randomCaseId(cryptoApi);
    const events = [];
    async function append(type, details) {
      const body = {
        sequence: events.length + 1,
        type,
        timestamp: now.toISOString(),
        clockSource: "DEVICE_CLOCK_UNTRUSTED",
        previousHash: events.length ? events[events.length - 1].hash : null,
        details
      };
      const hash = await digest(new TextEncoder().encode(canonical(body)), cryptoApi);
      events.push({ ...body, hash });
    }
    await append("CASE_CREATED", { caseId, schemaVersion: "1.0" });
    await append("EVIDENCE_FINGERPRINTED", {
      filename: String(file.name || "unnamed-file").slice(0, 255),
      mediaType: String(file.type || "unknown").slice(0, 120),
      sizeBytes: Number(file.size) || fileBytes.byteLength,
      sha256: fileHash
    });
    await append("FINDINGS_SNAPSHOT_RECORDED", {
      checksIncluded: Object.keys(input.report || {}),
      accountSourceContextIncluded: Boolean(input.sourceContext)
    });
    const passport = {
      schema: "org.virifixo.evidence-passport",
      schemaVersion: "1.0",
      caseId,
      createdAt,
      timestampTrust: "Device clock; not independently trusted or notarized.",
      evidence: {
        filename: String(file.name || "unnamed-file").slice(0, 255),
        mediaType: String(file.type || "unknown").slice(0, 120),
        sizeBytes: Number(file.size) || fileBytes.byteLength,
        sha256: fileHash,
        originalMediaEmbedded: false
      },
      findingsSnapshot: input.report || {},
      accountSourceContext: input.sourceContext || null,
      eventLog: events,
      eventChainHead: events[events.length - 1].hash,
      limitations: [
        "A SHA-256 hash identifies these exact bytes; it does not establish who created the media or whether depicted events are true.",
        "The event log is hash-linked and tamper-evident only within this exported package; it is not an independent trusted timestamp or notarization.",
        "The device clock is not independently trusted.",
        "No antivirus or malware scan is performed by this Evidence Passport.",
        "Original media bytes are not embedded; retain the original file to verify its fingerprint."
      ]
    };
    return passport;
  }
  async function verifyPassport(passport, originalFile, cryptoApi) {
    cryptoApi = cryptoApi || (root && root.crypto);
    if (!cryptoApi || !cryptoApi.subtle) throw new Error("Secure local cryptography is unavailable.");
    if (!passport || passport.schema !== "org.virifixo.evidence-passport" || !Array.isArray(passport.eventLog)) {
      return { ok: false, eventsValid: false, originalFileMatch: null, error: "Unsupported or malformed Evidence Passport." };
    }
    let previousHash = null;
    for (let i = 0; i < passport.eventLog.length; i++) {
      const event = passport.eventLog[i];
      const { hash, ...body } = event;
      if (body.sequence !== i + 1 || body.previousHash !== previousHash) {
        return { ok: false, eventsValid: false, originalFileMatch: null, error: "Event order or previous-hash link is invalid." };
      }
      const expected = await digest(new TextEncoder().encode(canonical(body)), cryptoApi);
      if (expected !== hash) {
        return { ok: false, eventsValid: false, originalFileMatch: null, error: "An event was changed or its hash is invalid." };
      }
      previousHash = hash;
    }
    if (!passport.eventLog.length || previousHash !== passport.eventChainHead) {
      return { ok: false, eventsValid: false, originalFileMatch: null, error: "Event-chain head does not match." };
    }
    let originalFileMatch = null;
    if (originalFile) {
      const bytes = await originalFile.arrayBuffer();
      originalFileMatch = await digest(bytes, cryptoApi) === passport.evidence.sha256;
    }
    return { ok: true, eventsValid: true, originalFileMatch, error: null };
  }
  const api = { createPassport, verifyPassport };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  if (root) root.VIRIFIXOEvidencePassport = api;
})(typeof window !== "undefined" ? window : globalThis);
