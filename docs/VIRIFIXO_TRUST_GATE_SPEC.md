# VIRIFIXO TRUST GATE — Product and Integration Specification

**Status:** Proposal / engineering specification. This document does not claim that the feature is implemented, independently validated, or approved by any platform.

**Product promise:** Verify before you click. Verify before you upload.

## 1. Product objective

VIRIFIXO TRUST GATE is a platform-integrable verification layer that can be offered at the moment a user is about to open an external link, share a link, or upload a media file. The goal is to provide explainable, privacy-conscious signals before the action—not to replace the host platform's own safety systems.

The integration should be opt-in or invoked by a clear platform policy. A host platform remains in control of the final user experience and enforcement decision.

## 2. Initial user journeys

### A. Pre-click link review

1. The host platform passes the candidate URL to a TRUST GATE adapter.
2. The adapter normalizes and parses the URL without opening it.
3. Local checks identify deceptive hostnames, suspicious URL structure, unsafe schemes, credential-in-URL patterns, and risky redirect patterns when they can be safely observed.
4. Where authorized and configured, a reputation provider can return a separately labeled result.
5. TRUST GATE returns a structured assessment with reasons, evidence source, timestamp, and limitations.
6. The host decides whether to show a warning, allow the user to continue, or apply its own policy.

**Important:** URL syntax checks alone cannot establish that a site is safe. A result with no detected indicators must never be presented as a safety guarantee. Redirect destinations and reputation can change after the check.

### B. Pre-upload file review

1. The host or user selects a file.
2. The client computes a SHA-256 fingerprint and reads available file properties locally.
3. File type is checked against content signatures where supported; extension and MIME type are treated as hints, not proof.
4. The client can produce a local evidence record and optionally pass a file to a separately authorized malware-scanning provider.
5. The result distinguishes metadata review, structural validation, reputation checks, and malware scanning. Each is marked performed, not performed, unavailable, or inconclusive.

**Important:** VIRIFIXO must not claim antivirus or malware detection until a real scanning engine is integrated, licensed/authorized, and tested against a maintained test corpus. Do not execute submitted files.

## 3. Integration options

- **SDK / client component:** for a platform to invoke a local pre-click or pre-upload check inside its own UI.
- **REST API:** for URL-only assessments and metadata/evidence operations where sending the URL is permitted. Do not send original media by default.
- **Browser extension / share-target companion:** an optional route for users when a platform does not offer a native integration. This is a fallback, not equivalent to first-party platform integration.
- **Partner adapter:** a thin interface to a platform's existing threat-intelligence, reputation, or malware-scanning service. Prefer the platform's own authoritative security data over duplicating it.

## 4. Structured result contract (proposed)

A result should include:
- `schemaVersion`, `caseId`, `checkedAt`
- `subjectType`: `url` or `file`
- `verdict`: `no_indicators_found`, `review_recommended`, `known_threat`, or `inconclusive`
- `riskSignals[]`: stable signal code, human-readable explanation, severity, and source
- `checks[]`: check name, status (`performed`, `not_performed`, `unavailable`, `inconclusive`), and version/provider
- `privacy`: whether any data left the device, what was sent, and retention policy
- `limitations[]`: explicit caveats
- `evidenceHash`: optional SHA-256 digest of the canonical result for later integrity checks

Do not collapse all results into a single green/red indicator. Keep signal severity and confidence separate, and never label an unscanned file “clean”.

## 5. Privacy and security requirements

- Local-first checks wherever practical; original media is not uploaded by default.
- Never collect platform credentials, session cookies, private messages, or private account data.
- Redact URL query strings and fragments from logs by default because they may contain tokens.
- Do not fetch arbitrary URLs from a privileged backend without strict SSRF protections, DNS/IP validation, redirect limits, and egress controls.
- Do not follow links automatically in the first prototype.
- Do not expose API keys in the mobile app or public repository.
- Define data minimization, retention, deletion, and incident-response rules before any partner pilot.
- Use a maintained malware scanning provider only through an approved integration; no file execution.

## 6. MVP phases

### Phase 0 — evidence and baseline
- Finish and verify the existing Evidence Passport/report prototype.
- Record the current SafeLink behavior and its precise limitations.
- Create a repeatable test corpus of benign and intentionally suspicious URL examples.
- Establish latency, false-positive, false-negative, and privacy measurements.

### Phase 1 — Pre-click prototype
- Build a standalone UI that accepts a URL and returns an explainable result.
- Add strict URL parsing, lookalike-domain checks, scheme checks, user-info checks, and safe display of the destination.
- Add optional reputation-provider adapter behind a server-side boundary; do not claim coverage until configured and tested.
- Keep it separate from production and from the pending YouTube API review.

### Phase 2 — Pre-upload prototype
- Extend local file fingerprinting and metadata review.
- Add file-signature validation for supported formats.
- Define a provider interface for malware scanning; integrate only after licensing, privacy, and test requirements are met.
- Connect results to Evidence Passport without embedding the original media.

### Phase 3 — partner pilot package
- Publish SDK/API documentation, sample integration, threat model, privacy statement, and reproducible test results.
- Offer a narrowly scoped pilot with a platform team. Do not imply endorsement or affiliation.
- Measure user friction, latency, false positives, missed detections, and operational cost.

## 7. Acceptance tests

### URL
- Reject or clearly flag non-HTTPS schemes for web navigation.
- Detect deceptive hostnames and Unicode/punycode edge cases.
- Detect user-info credentials and suspicious port/host combinations.
- Handle shortened URLs as unresolved/inconclusive unless safely expanded through a controlled service.
- Never open a URL during local syntax analysis.
- Never call a URL safe solely because no local indicators were found.
- Strip or redact query and fragment values from logs.

### File
- SHA-256 is stable for identical bytes and changes when bytes change.
- Mismatched extension/MIME/signature is reported as a mismatch, not silently accepted.
- Unsupported or malformed files return inconclusive/unsupported.
- Original file remains local unless the user and host explicitly authorize a provider scan.
- A malware scan is reported as not performed when no scanning engine is connected.

### Integration and operations
- API responses conform to a versioned schema.
- Secrets never appear in client bundles or logs.
- Enforce request size, rate, timeout, and redirect limits.
- Log only minimized, redacted telemetry.
- Test accessibility and clear user choices to proceed/cancel.

## 8. What VIRIFIXO offers a platform

A platform can evaluate:
- A privacy-first client-side workflow.
- Explainable, auditable signals instead of a black-box “safe” label.
- Portable evidence records and repeatable verification.
- A vendor-neutral integration layer that can complement the platform's existing threat-intelligence and malware-scanning systems.

The partner request is a **technical evaluation or limited pilot**, not a claim that the platform should replace its existing protections. Commercial options may include licensing, integration, or acquisition discussions after demonstrated results.

## 9. Current non-claims

This proposal does not claim:
- That VIRIFIXO currently blocks all phishing, malware, or malicious redirects.
- That any file is malware-free.
- That metadata proves authenticity, ownership, or identity.
- That a clean result guarantees safety.
- That YouTube, Google, Meta, OpenAI, or another company endorses, partners with, or has approved VIRIFIXO.
- That the TRUST GATE prototype is already implemented.

## 10. Review boundary

Implement and test this work on an isolated development branch. Do not change the public website, production API, current YouTube API review configuration, or public release until separately authorized.
