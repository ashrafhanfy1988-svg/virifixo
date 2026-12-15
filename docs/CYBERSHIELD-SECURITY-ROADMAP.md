# CyberShield Security Roadmap and Acceptance Gates

**Status:** Planning document on an isolated development branch. This is not a shipped security product, a malware-scanning service, or a claim that VIRIFIXO prevents hacking.

## 1. Current verified scope and limits

The `feature/cybershield-safelink` development branch describes an initial SafeLink prototype:

- `POST /api/safelink/analyze` performs URL-string and structure heuristics only.
- It does not open destinations, resolve DNS, follow redirects, fetch page content, or query external reputation providers.
- It rejects local/private destinations and non-HTTP(S) schemes.
- It applies best-effort in-memory throttling; counters are process-local and are not a global multi-instance control.
- QR Shield decodes a selected QR image locally in supported browsers and presents the payload as inert text. It does not open a destination automatically.
- Heuristic results are indicators, not proof that a URL is safe or malicious.

These limits must remain visible in product copy and reports. Do not label the current feature as antivirus, malware removal, hacker prevention, or a guarantee of safety.

## 2. Proposed capability roadmap

### A. SafeLink — URL and phishing risk assessment

1. Preserve strict URL parsing and reject malformed schemes, credentials in URLs, deceptive hostnames, localhost/private/reserved destinations, and unsupported protocols.
2. Add maintained domain/URL reputation feeds only after provider terms, coverage, data retention, privacy, cost, and false-positive handling are reviewed.
3. Treat provider timeouts and unavailable services as **unknown / unable to check**, never as safe.
4. If a future server-side fetch is introduced, isolate it behind a dedicated egress-restricted service with DNS rebinding defenses, redirect re-validation, response-size/time limits, content-type controls, and no access to internal networks or metadata endpoints. Do not add page fetching to the current prototype as a shortcut.
5. Show the reasons, evidence source, check time, and limitations for every risk indicator.

### B. QR Shield

1. Keep decoding on-device and show decoded content as inert text.
2. Never auto-open a decoded URL or execute a QR payload.
3. Apply the same SafeLink checks only after an explicit user action.
4. Clearly report unsupported browser/API capability; do not silently skip analysis.
5. Test malformed, oversized, non-URL, Unicode/lookalike, and redirect-style payloads.

### C. File and media threat screening

1. Preserve the current local-only media workflow by default; selected image/video bytes must not be silently uploaded.
2. Add local file-type validation using file signatures where feasible, not extensions alone; enforce strict size, pixel, duration, and resource limits.
3. For genuine malware scanning, evaluate a reputable scanning provider or isolated scanning engine. No provider is selected or connected yet.
4. Before any external scan, disclose exactly what file data leaves the device, the recipient/provider, retention implications, and whether the provider may share samples. Require a separate affirmative user action.
5. Never claim that metadata/EXIF inspection or media authenticity analysis is antivirus scanning.
6. Do not execute, preview active content from, or unpack untrusted archives in the main application process.

### D. Android and account/device security guidance

1. Keep API credentials server-side; never embed YouTube or threat-intelligence secrets in APKs or frontend assets.
2. Use HTTPS only, least-privilege Android permissions, safe WebView settings, dependency updates, and signed release artifacts.
3. Add clear guidance for suspicious links, app permissions, device updates, and account multi-factor authentication.
4. Describe this as risk-reduction guidance, not a tool that can detect or stop every hack, virus, spyware, or account takeover.

## 3. Security engineering requirements

- Maintain a threat model covering phishing, malicious QR payloads, malicious files, API abuse, credential leakage, SSRF, DNS rebinding, denial of service, dependency compromise, and privacy leakage.
- Validate and bound all untrusted input; use safe output encoding; avoid logging URLs containing secrets or sensitive query parameters.
- Keep API keys in managed server environment variables and rotate them if exposure is suspected.
- Apply authentication/authorization to any future private or user-specific data; do not introduce accounts or telemetry without a documented need and privacy review.
- Rate limits must be measured at the actual hosting ingress. Process-local limits must not be described as globally enforced.
- Run dependency and secret scans in CI; pin or constrain dependencies and review security advisories.
- Provide a vulnerability-reporting contact and a documented incident/credential-rotation procedure before public security claims.

## 4. Required automated and manual acceptance tests

| Area | Minimum acceptance evidence |
|---|---|
| URL parser | Valid/invalid scheme, deceptive host, credentials, Unicode hostname, IP literals, localhost/private/reserved ranges, malformed encoding |
| Redirect / fetch isolation | No outbound fetch in the current prototype; if later added, redirect re-validation, DNS rebinding, private-IP and metadata-endpoint denial, strict time/size caps |
| QR Shield | Payload remains inert; no automatic navigation; explicit SafeLink handoff only; unsupported-browser and malformed-image handling |
| File guardrails | Empty/oversized/unsupported files rejected; signature/type mismatch handled; resource caps; local bytes absent from network requests |
| API security | CORS allowlist, body limits, security headers, rate-limit behavior, safe errors, no secret leakage |
| Android | HTTPS-only networking, permission review, WebView configuration, package/signature checks, dependency review, physical-device acceptance |
| Privacy | Network inspection proves local files are not uploaded by default; external scan requires informed opt-in |
| Release | Reproducible CI evidence, reviewed findings, documented limitations, rollback plan, and owner approval before any production change |

## 5. Release gates and sequencing

1. **Prototype gate:** tests and documentation only; no production deployment.
2. **Staging gate:** isolated staging environment with no production YouTube API key; validate ingress, CORS, rate limits, and network behavior.
3. **Provider gate:** select any reputation/malware provider only after privacy, legal, cost, and retention review. No paid provider or subscription is authorized by this roadmap.
4. **Device gate:** physical Android tests and permission/privacy review.
5. **Public release gate:** security review, documented false-positive/false-negative limitations, support contact, privacy/terms updates, monitoring, rollback, and explicit owner approval.

## 6. Non-goals and truthful product language

- No promise of complete protection against hackers, viruses, spyware, ransomware, or account compromise.
- No claim that a low-risk SafeLink result means a URL is safe.
- No claim that QR decoding, EXIF inspection, or YouTube public metadata proves media authenticity.
- No automatic file upload, URL browsing, or execution of untrusted content.
- No production configuration, public site, Render deployment, YouTube API scope, API key, billing, or Play Store publication changes from this planning branch.

**Product wording:** “VIRIFIXO provides media-verification support and selected security risk indicators. Results are limited by available evidence and do not replace endpoint protection, browser security, or professional incident response.”
