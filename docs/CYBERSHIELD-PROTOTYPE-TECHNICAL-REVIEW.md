# CyberShield Prototype Technical Review

**Review date:** 2026-12-15  
**Review scope:** Static source review of `feature/cybershield-safelink` as represented by `integration/safelink-current-staging`, plus the existing CyberShield roadmap.  
**Status:** Engineering review notes only. No production code, deployment, provider integration, or security certification is implied.

## Executive assessment

SafeLink and QR Shield are useful prototypes for *preliminary URL-risk indicators*. They are not antivirus, malware scanners, browser isolation, or protection against account compromise. The current design has an important safety property: analysis is based on URL/QR text and does not need to open the destination. Keep that property unless a separately isolated and security-reviewed design is approved.

## Findings

### 1. QR Shield and SafeLink use separate host/IP classification logic
- The backend SafeLink module uses Node's `net.isIP` and has explicit handling for several private, loopback, link-local, shared, documentation, benchmarking, and multicast IPv4 ranges, plus selected IPv6 special-use ranges.
- The QR Shield browser module implements a separate, smaller private-host classifier. Its IPv4/IPv6 coverage is not identical to the backend implementation.
- This creates inconsistent verdicts for edge-case IP literals and increases the chance that the two features drift.

**Required action:** Before describing the two checks as equivalent, consolidate the classification rules into a shared, testable specification (or maintain mirrored test vectors). Add cases for IPv4 shorthand/encoded forms normalized by the URL parser, IPv4-mapped IPv6, IPv6 loopback/link-local/unique-local/documentation ranges, IPv4 special-use ranges, trailing-dot hostnames, and Unicode dot variants.

**Impact today:** This is a consistency and accuracy issue, not an SSRF exploit in the reviewed design, because the prototype does not fetch or connect to the supplied destination. Do not add server-side fetching to either route as a quick fix.

### 2. Rate limiting is process-local
The API maintains separate in-memory fixed-window maps for YouTube verification and SafeLink. These counters reset on restart and are not shared between multiple instances. A per-process bucket cap limits memory growth, but does not create a global service-wide quota.

**Required action:** Validate the real hosting ingress and deployment instance count in isolated staging. Then either enforce a single instance or select a shared limiter store after privacy, cost, and operational review. Do not claim global per-user/IP enforcement until measured at the real ingress.

### 3. Proxy trust must be verified in the actual hosting topology
The server configures Express proxy trust through `TRUST_PROXY_HOPS`, defaulting to one hop. The correct value depends on the real proxy chain. An incorrect value can cause incorrect client-IP attribution and weaken IP-based throttling.

**Required action:** In staging only, document the actual Render/proxy path and test forged `X-Forwarded-For` values from the client side. Set the hop count only from observed infrastructure evidence. Do not change Production during the YouTube review.

### 4. Risk scores and brand heuristics can produce false positives and false negatives
The URL checks rely on local string/structure heuristics, including shortened-domain lists, suspicious terms, brand-name matching, and Unicode lookalike checks. These indicators cannot determine ownership, page behavior, reputation, or the final destination of a shortened/redirecting URL.

**Required action:** Keep verdict wording explicitly preliminary. Add a test corpus with benign lookalikes, legitimate third-party subdomains, punycode/homograph examples, nested redirect parameters, shortened URLs, and common phishing patterns. Measure false positives and false negatives before tuning scores. Unknown must remain unknown, not safe.

### 5. QR payload handling needs continued inert-display guarantees
QR payloads can represent web URLs, Wi-Fi configuration, contact cards, communication actions, and other URI schemes. Sensitive values such as Wi-Fi passwords and URL tokens must not be echoed into logs or sent to external services.

**Required action:** Keep QR payloads as inert text; never auto-navigate, invoke a URI handler, or submit payloads externally. Add browser-level tests proving that scanning/decoding alone causes no navigation or network request, and that sensitive payload fields are redacted from user-visible diagnostics and logs.

### 6. Malware scanning is not implemented
The reviewed code does not scan file contents for malware. EXIF analysis, media authenticity checks, URL heuristics, and QR decoding are not antivirus capabilities.

**Required action:** Preserve local-only media processing by default. Any future malware scanner requires a separately evaluated provider/engine, explicit user opt-in before file bytes leave the device, clear retention/sharing disclosure, and a documented cost/privacy review. No provider or paid service is selected by this review.

## Minimum regression gate before Staging acceptance

- Shared URL/IP test vectors pass in backend SafeLink and browser QR Shield.
- Malformed URLs, credentials-in-authority, deceptive hostnames, Unicode/punycode, IP literals, special-use IP ranges, and overlong inputs are covered.
- QR scan/parse produces no automatic navigation, URI launch, upload, or telemetry.
- Sensitive QR and URL parameters are not logged or unnecessarily displayed.
- SafeLink provider timeout/unavailability (if a provider is added later) returns **unknown / unable to check**, never a safe verdict.
- Rate limits are tested through the actual staging ingress, including forged forwarding headers and multi-instance behavior.
- API responses contain no secrets or upstream stack details; request size and time are bounded.
- Android permission, WebView, HTTPS, package identity, signing, and dependency checks are separately documented.

## Release boundary

This review does not authorize a merge, staging provisioning, Production change, Render/Cloudflare change, API-key change, external scanning provider, paid service, Play Store publication, or YouTube communication. The existing PR remains Draft until the findings are addressed and acceptance evidence is available.
