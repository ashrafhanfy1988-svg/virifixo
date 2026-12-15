# MediaGuard: Threat-Screening Architecture Proposal

**Status:** Design proposal only. No malware scanner, antivirus engine, provider, upload endpoint, or paid service is implemented or selected.

## 1. Product promise and limits

MediaGuard is a proposed file-risk screening workflow, not a promise that VIRIFIXO can prevent every virus, exploit, spyware infection, ransomware event, or account compromise.

Keep these outcomes distinct:
- **Local file checks:** file size, declared MIME type, filename extension, and file-signature consistency where supported. These detect malformed or suspicious packaging, not malware by themselves.
- **Media analysis:** EXIF, image/video structure, frame extraction, and authenticity indicators. These are not malware scanning.
- **Threat scan:** a separately integrated and validated scanning engine/provider that inspects file content. This does not guarantee detection of all threats.

Never label a file “safe” solely because local checks or a provider scan found no detection. Prefer “No threat detected by this scan” with engine, timestamp, coverage, and limitations.

## 2. Default data-flow rule

1. Files remain on the user's device for existing local media analysis.
2. No file bytes, extracted frames, object URLs, or metadata are transmitted by default.
3. External scanning is a separate user-initiated action, never bundled silently with EXIF/media analysis.
4. Before upload, show the provider name, exact data sent, purpose, retention/sharing policy, region if known, and whether samples may be retained or shared.
5. Require a distinct affirmative opt-in for each file or clearly scoped batch. Cancellation must stop the transfer where technically possible.
6. If the provider's retention or sample-sharing terms cannot be established, do not enable that provider.

## 3. Provider evaluation gates

Evaluate candidates against a written scorecard before selecting one:
- Detection coverage and independent evaluation evidence.
- File types, archive handling, maximum size, and timeout limits.
- Whether samples are retained, shared with partners, or made available to researchers.
- Data residency, privacy terms, deletion process, and contractual commitments.
- API authentication, quotas, rate limits, outage behavior, and abuse controls.
- False-positive appeal process and ability to identify engine/signature version.
- Cost at realistic usage levels, including free-tier limits and overage behavior.
- Legal terms for commercial use and any restrictions on user-submitted content.

Do not assume that a public multi-engine scanning service is private: sample-sharing and retention terms must be checked before any integration. No paid provider or subscription is authorized by this document.

## 4. Proposed isolated service boundary

If a provider is approved later:
- Create a dedicated backend route/service separate from YouTube verification and SafeLink.
- Keep provider credentials server-side in managed secrets; never embed them in browser code or APKs.
- Accept only bounded file types and sizes; validate actual content signatures, not only filename or browser MIME.
- Use strict request size, execution time, concurrency, and per-user/IP limits.
- Do not execute, unpack, render, or open submitted files in the API process.
- Store no file by default. If temporary storage is technically required, use encrypted isolated storage, random object names, strict expiry, and verified deletion.
- Do not log file contents, raw samples, sensitive filenames, or credentials.
- Return a scan job identifier and minimal status; do not expose provider tokens or internal error details.
- Treat provider timeout, quota exhaustion, unsupported type, and unavailable service as **Unable to scan / Unknown**, never as clean.
- Prevent the scan service from accessing internal networks, cloud metadata endpoints, or unrelated production services.

## 5. User-facing result states

| State | Meaning | Required wording |
|---|---|---|
| Not scanned | No threat engine was run | “Not scanned for malware” |
| Local checks only | Format/resource checks completed | “Basic file checks only; not antivirus” |
| No detection | Configured engine completed without a detection | “No threat detected by [engine] at [time]; this is not a guarantee” |
| Detection | Engine reported a suspicious or malicious result | “Potential threat detected; do not open or execute this file” |
| Unable to scan | Timeout, quota, unsupported type, or provider outage | “Unable to scan; result unknown” |
| Conflicting results | Engines disagree or confidence is insufficient | “Inconclusive; treat cautiously” |

Never silently convert “Unable to scan” or “Not scanned” into a green/safe state.

## 6. Acceptance tests before any release

- No network request occurs during local-only image/video analysis.
- No upload occurs until the separate external-scan consent is explicitly accepted.
- Cancel/reject consent sends no bytes.
- Upload size/type limits are enforced server-side and client-side.
- Signature mismatch, malformed input, empty file, oversized file, and timeout are handled safely.
- Provider outage, quota limit, unknown file type, and ambiguous verdict return Unknown/Inconclusive.
- Provider credentials are absent from frontend bundles, APKs, logs, and API responses.
- Retention expiry and deletion are tested if temporary storage is used.
- Network inspection confirms only the disclosed file and required metadata are transmitted.
- Privacy notice, terms, provider terms, support contact, incident response, and rollback plan are reviewed before public release.
- Tests run on the exact proposed commit and manual browser/Android acceptance is recorded.

## 7. Release sequence

1. **Now:** documentation, local tests, threat model, and provider comparison only.
2. **Later isolated staging:** build a mock scanner interface with synthetic fixtures only; no real uploads and no production keys.
3. **Provider decision:** compare privacy, legal, technical, and cost terms; request explicit owner approval before any paid integration.
4. **Integration:** implement the dedicated service and consent UI in a development branch; run independent security review.
5. **Release:** only after exact-commit CI, manual privacy/network checks, Android testing, support readiness, and explicit owner approval.

## 8. Relationship to existing VIRIFIXO features

- SafeLink evaluates URL structure and local risk indicators; it does not fetch the destination or scan downloaded files.
- QR Shield decodes QR content locally and keeps it inert; it is not a malware scanner.
- EXIF and video-frame analysis are media-verification aids, not antivirus.
- YouTube public metadata is a separate workflow and is not evidence that a file is malware-free or authentic.

**Current implementation status:** this document is a proposal. No new capability is enabled, no provider is connected, and no production or YouTube-review environment is changed.
