# VIRIFIXO Security Hardening Plan — December 2026

## Purpose and release boundary

This document is a development plan only. It does not change the public website, the Render production service, the YouTube Data API integration, or the current YouTube API review posture. Implement future changes on isolated branches and review them before any deployment.

VIRIFIXO must describe security functions precisely. A URL reputation check is not a malware scan; EXIF inspection is not proof of authenticity; a media preview is not antivirus protection.

## Current baseline observed in `server.js` on `main`

The current API already:
- disables Express' `X-Powered-By` header;
- sets `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `X-Frame-Options: DENY`, and `Cache-Control: no-store`;
- restricts CORS response headers to the GitHub Pages origin and localhost;
- limits JSON request bodies to 10 KB;
- accepts only HTTPS URLs on the explicit YouTube host allowlist, with credentials and custom ports rejected;
- calls YouTube Data API v3 server-side, with the API key read from the Render environment rather than frontend code;
- uses a 15-second timeout for the upstream YouTube API request;
- returns a disclaimer that public platform statistics do not prove content authenticity.

These controls are useful, but they do not constitute a complete application-security or antivirus solution.

## Priority 1 — API abuse and operational safety

1. Add rate limiting to `POST /api/verify` before enabling wider public use. Use a maintained middleware, conservative per-IP limits, and a clear `429` response. Confirm behavior behind Render's proxy before trusting forwarded IP headers.
2. Add bounded concurrency for upstream YouTube requests so bursts cannot exhaust the service or API quota.
3. Validate request content type and reject unexpected fields and malformed values consistently.
4. Keep error responses generic where appropriate; do not return stack traces, API keys, upstream request URLs, or internal configuration.
5. Keep logs free of API keys and avoid retaining full user-submitted URLs longer than operationally necessary.
6. Add health/readiness checks that do not reveal secrets or unnecessary configuration details.

## Priority 2 — Browser and supply-chain protection

1. Review the public frontend for a restrictive Content Security Policy compatible with its actual scripts and styles; test before enforcing.
2. Add security headers to the static-site deployment where supported, including a carefully tested CSP and `Permissions-Policy`.
3. Pin and review dependencies; run `npm audit` and a dependency update workflow on a development branch. Do not apply automatic major upgrades to production.
4. Add secret scanning to repository CI and ensure `YOUTUBE_API_KEY` is never committed, logged, or shipped in Android/web assets.
5. Protect GitHub Actions with least-privilege token permissions and pinned third-party actions where practical.

## Priority 3 — User-facing protection tools (future product scope)

### SafeLink
- Normalize and validate URLs locally.
- Detect deceptive hostnames, suspicious schemes, embedded credentials, unusual ports, and redirect chains where safely resolvable.
- Integrate a reputable URL reputation/threat-intelligence provider only after privacy, licensing, cost, and retention terms are reviewed.
- Explain the evidence and limitations. Never label a URL “100% safe.”

### QR Shield
- Decode QR codes on-device where possible.
- Show the decoded destination before opening it.
- Send only the URL (not the source image) to an optional reputation check, with explicit user notice if an external provider is used.
- Warn on lookalike domains, unsafe schemes, and suspicious redirects.

### MediaGuard
- Keep image/video metadata extraction and frame previews local by default.
- Clearly distinguish metadata anomalies and visual indicators from verified manipulation.
- Do not upload private media to third parties without explicit, informed user consent.

### Malware and virus protection boundary
- Do not claim that VIRIFIXO detects or removes viruses until a tested scanning engine and update/signature process are actually integrated.
- A future file-scanning feature should use a reputable endpoint or isolated scanning service, strict file-size/type limits, malware-safe sandboxing, retention controls, and explicit consent.
- Do not execute user files, macros, scripts, or embedded content. Do not treat QR decoding, URL checks, EXIF extraction, or file-type detection as antivirus scanning.
- For Android, use platform-supported app permissions and safe installation practices; never ask users to disable Play Protect or weaken device security.

## Verification plan (not yet run)

Create automated tests for:
- allowed and rejected CORS origins, including preflight requests;
- oversized, malformed, and wrong-content-type JSON requests;
- non-YouTube domains, HTTP URLs, credentials, custom ports, malformed video IDs, and unsupported channel URL forms;
- rate-limit thresholds and recovery behavior once rate limiting is implemented;
- upstream timeout, quota exhaustion, missing API key, and upstream error handling;
- ensuring response bodies and logs never contain the API key;
- security headers on success, validation failure, rate limit, and server error responses.

For each test run, record the commit SHA, command, date, environment, and pass/fail result. A test that has only been written must be marked **not run**.

## Release gates

- No changes to the production Render service, public GitHub Pages site, YouTube API key, or Google Cloud project as part of this planning document.
- No merging or deployment until code review and tests pass.
- Preserve the current YouTube API review posture and the public version while the review is pending.
- Any paid threat-intelligence, antivirus, hosting, or API service requires explicit owner approval before activation.
- Keep all public claims aligned with features that are implemented and verified.
