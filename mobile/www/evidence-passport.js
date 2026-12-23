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
  const MAX_EVIDENCE_FILE_BYTES = 100 * 1024 * 1024;
  async function createPassport(input, cryptoApi, now) {
    cryptoApi = cryptoApi || (root && root.crypto);
    now = now || new Date();
    if (!cryptoApi || !cryptoApi.subtle || typeof cryptoApi.getRandomValues !== "function") {
      throw new Error("Secure local cryptography is unavailable in this app environment.");
    }
    const file = input && input.file;
    if (!file || typeof file.arrayBuffer !== "function") throw new Error("Choose a media file before creating an Evidence Passport.");
    if (!Number.isFinite(file.size) || file.size < 0) throw new Error("Media file size is unavailable.");
    if (file.size > MAX_EVIDENCE_FILE_BYTES) throw new Error("Media file exceeds the 100 MB Evidence Passport limit.");
    const fileBytes = await file.arrayBuffer();
    if (fileBytes.byteLength > MAX_EVIDENCE_FILE_BYTES) throw new Error("Media file exceeds the 100 MB Evidence Passport limit.");
    const fileHash = await digest(fileBytes, cryptoApi);
    const createdAt = now.toISOString();
    const caseId = randomCaseId(cryptoApi);
    const findingsSnapshot = input.report || {};
    const accountSourceContext = input.sourceContext || null;
    const findingsSha256 = await digest(new TextEncoder().encode(canonical(findingsSnapshot)), cryptoApi);
    const accountSourceContextSha256 = accountSourceContext
      ? await digest(new TextEncoder().encode(canonical(accountSourceContext)), cryptoApi)
      : null;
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
      checksIncluded: Object.keys(findingsSnapshot),
      findingsSha256,
      accountSourceContextIncluded: Boolean(accountSourceContext),
      accountSourceContextSha256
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
      findingsSnapshot,
      accountSourceContext,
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
    if (passport.eventLog.length !== 3) {
      return { ok: false, eventsValid: false, originalFileMatch: null, error: "Event-chain length does not match the supported passport format." };
    }
    let previousHash = null;
    for (let i = 0; i < passport.eventLog.length; i++) {
      const event = passport.eventLog[i];
      if (!event || typeof event !== "object" || Array.isArray(event) ||
          typeof event.hash !== "string" || !event.details || typeof event.details !== "object" ||
          Array.isArray(event.details)) {
        return { ok: false, eventsValid: false, originalFileMatch: null, error: "An event is malformed." };
      }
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
    if (previousHash !== passport.eventChainHead) {
      return { ok: false, eventsValid: false, originalFileMatch: null, error: "Event-chain length or head does not match the supported passport format." };
    }
    const [created, fingerprinted, findings] = passport.eventLog;
    const evidence = passport.evidence;
    const createdDetails = created.details || {};
    const fingerprintDetails = fingerprinted.details || {};
    const findingsDetails = findings.details || {};
    const findingsSha256 = passport.findingsSnapshot
      ? await digest(new TextEncoder().encode(canonical(passport.findingsSnapshot)), cryptoApi)
      : null;
    const accountSourceContextSha256 = passport.accountSourceContext
      ? await digest(new TextEncoder().encode(canonical(passport.accountSourceContext)), cryptoApi)
      : null;
    if (
      passport.schemaVersion !== "1.0" ||
      !evidence ||
      created.type !== "CASE_CREATED" ||
      createdDetails.caseId !== passport.caseId ||
      createdDetails.schemaVersion !== passport.schemaVersion ||
      created.timestamp !== passport.createdAt ||
      fingerprinted.type !== "EVIDENCE_FINGERPRINTED" ||
      fingerprintDetails.filename !== evidence.filename ||
      fingerprintDetails.mediaType !== evidence.mediaType ||
      fingerprintDetails.sizeBytes !== evidence.sizeBytes ||
      fingerprintDetails.sha256 !== evidence.sha256 ||
      findings.type !== "FINDINGS_SNAPSHOT_RECORDED" ||
      !Array.isArray(findingsDetails.checksIncluded) ||
      !passport.findingsSnapshot ||
      JSON.stringify([...findingsDetails.checksIncluded].sort()) !== JSON.stringify(Object.keys(passport.findingsSnapshot).sort()) ||
      findingsDetails.findingsSha256 !== findingsSha256 ||
      findingsDetails.accountSourceContextIncluded !== Boolean(passport.accountSourceContext) ||
      findingsDetails.accountSourceContextSha256 !== accountSourceContextSha256
    ) {
      return { ok: false, eventsValid: false, originalFileMatch: null, error: "Passport manifest does not match its hash-linked evidence and findings events." };
    }
    let originalFileMatch = null;
    if (originalFile) {
      if (typeof originalFile.arrayBuffer !== "function") {
        return { ok: false, eventsValid: true, originalFileMatch: null, error: "The selected original media file cannot be read." };
      }
      if (!Number.isFinite(originalFile.size) || originalFile.size < 0 || originalFile.size > MAX_EVIDENCE_FILE_BYTES) {
        return { ok: false, eventsValid: true, originalFileMatch: null, error: "Original media exceeds the 100 MB verification limit or its size is unavailable." };
      }
      const bytes = await originalFile.arrayBuffer();
      if (bytes.byteLength > MAX_EVIDENCE_FILE_BYTES) {
        return { ok: false, eventsValid: true, originalFileMatch: null, error: "Original media exceeds the 100 MB verification limit." };
      }
      originalFileMatch = await digest(bytes, cryptoApi) === evidence.sha256;
    }
    return { ok: true, eventsValid: true, originalFileMatch, error: null };
  }
  const api = { createPassport, verifyPassport };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  if (root) root.VIRIFIXOEvidencePassport = api;
})(typeof window !== "undefined" ? window : globalThis);
