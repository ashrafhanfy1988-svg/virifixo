# VIRIFIXO Technical Due-Diligence and Acceptance Matrix

**Status date:** 14 December 2026  
**Purpose:** Give a technical reviewer or prospective acquirer a reproducible way to distinguish implemented capabilities, automated evidence, pending acceptance tests, and roadmap proposals.

VIRIFIXO is an independent media-verification support project. It is not affiliated with, endorsed by, or an official partner of YouTube or Google. This document is an engineering status record, not a certification, security audit, acquisition offer, or claim that every listed capability is complete.

## Evidence rules

- **Implemented** means code exists; it does not mean independently validated.
- **CI passed** means the named automated checks/build completed; it does not prove hosted behavior or physical-device acceptance.
- **Device/host acceptance** requires a recorded test on the actual target device or deployed environment.
- **Proposed** means roadmap only; do not describe it as an available feature.
- Every test record should include date/time (UTC), commit SHA, environment, device/browser, steps, expected result, actual result, and sanitized evidence. Never record API keys, tokens, private user data, or unredacted secrets.

## Current capability and evidence matrix

| Area | Current implementation / evidence | Acceptance still required | Claim permitted today |
|---|---|---|---|
| Public YouTube metadata | Render backend uses YouTube Data API v3 for public video/channel metadata. The API key is server-side (YOUTUBE_API_KEY). Supported channel paths are /@handle, /channel/UC..., and /user/username. | Confirm current production health and perform controlled live video + channel requests; capture sanitized responses and quota behavior. | Public metadata lookup is implemented in the web/API track. Metadata is not proof of identity or authenticity. |
| YouTube API in Android | Draft PR #22 connects the Android preview to POST /api/verify; CI workflow #49 passed on commit 7cade0bf380f440df7bae960daf8add15fe52609. | Review PR #23 CORS dependency, deploy only after owner approval, test HTTPS WebView preflight and real requests on a physical Android device. | Android API wiring is prepared and CI-built; live device-to-Render acceptance is pending. |
| Android embedded playback | Embedded player is designed as a separate explicit user action from metadata verification. | Test supported URLs, player lifecycle, type switching, navigation away/back, and failure states on device. | Separate playback path is present in the preview design; do not imply YouTube endorsement or in-YouTube integration. |
| Local image inspection | Android prototype reads a limited set of JPEG EXIF text fields locally. A separate PR addresses EXIF sub-IFD DateTimeOriginal parsing with a synthetic regression fixture. | Test representative JPEGs from multiple camera vendors, missing/corrupt EXIF, orientation, PNG/WebP behavior, and timezone/date ambiguity. | Limited local JPEG metadata inspection only; EXIF is editable and cannot establish authenticity. |
| Local video inspection | Android prototype previews selected video and samples five evenly spaced frames locally using browser media/canvas APIs. | Test supported codecs, short/long files, rotation, memory pressure, seek failures, cleanup, and frame timestamps on physical devices. | Five local frame samples; not forensic-grade decoding and not proof of authenticity. |
| Local-file privacy | Prototype flow is designed to process selected media locally without upload; CI includes assertions against common upload primitives in the local-media page. | Verify with browser/WebView network inspection during real device tests; record that no media bytes leave the device for this workflow. | Local-first behavior is intended and source-checked; independent network acceptance remains required. |
| API security and input handling | PR #25 adds contract tests for CORS, malformed/oversized JSON, URL validation, security headers, missing configuration, and secret non-disclosure. Latest documented workflow #8 passed. | Review dependency/stack order with PR #23; run tests against the deployed service after separately approved deployment. | Automated server-contract checks passed in CI; hosted production behavior is not certified by CI alone. |
| Android packaging | Android debug APK assembled in CI; latest PR #22 notes workflow #49 succeeded and an internal artifact was uploaded. | Install the exact artifact on the target Samsung A16 and at least one additional Android version; test permissions, picker, playback, analysis, rotation, and lifecycle. | Debug APK compilation passed; physical-device acceptance is not yet established by CI. |
| Subscription / billing | Android plan screen is explicitly placeholder-only. No account service, subscription backend, Google Play Billing, or payment collection is implemented. | Separate product, legal, tax, pricing, billing-security, refund, and Play Console review before any commercial activation. | Plans are concepts only; no paid subscription is available. |
| Advanced forensics / AI detection / provenance | These are roadmap candidates, not evidence of shipped capabilities. | Define datasets, ground truth, measurable error rates, model provenance, adversarial tests, confidence calibration, and independent evaluation before making detection claims. | Roadmap only unless a specific feature is separately implemented and validated. |

## Current change-control boundaries

- Keep development on isolated branches and pull requests.
- Do not merge to main, deploy to GitHub Pages or Render, change production secrets/configuration, submit to Google Play, or incur paid costs without explicit owner approval.
- Preserve the currently published version and the existing YouTube API review posture.
- Do not send external acquisition or partnership communications without explicit approval.
- A PR, mockup, roadmap item, CI run, or internal APK is not evidence of a production release or buyer interest.

## Minimum acquisition-review package

1. Repository map, branch/PR inventory, dependency manifests, and reproducible build instructions.
2. Test matrix with CI links, commit SHAs, pass/fail outcomes, and explicit limitations.
3. Physical-device test report with exact APK SHA-256 and device/Android version.
4. API contract and sanitized examples for valid, invalid, quota-limited, and unconfigured cases.
5. Data-flow and privacy map identifying local processing, server requests, retention, and third-party services.
6. Threat model and independent security-review backlog; do not label the project penetration-tested without a completed report.
7. Software bill of materials (SBOM), dependency/license review, and documented ownership/provenance of code and assets.
8. Roadmap clearly separating shipped, in-progress, and proposed capabilities.

## Reviewer acceptance record template

For each test, record:

- Test ID and capability:
- Commit SHA / PR:
- Date and time (UTC):
- Environment / device / OS / browser:
- Preconditions and test data (non-sensitive):
- Steps:
- Expected result:
- Actual result:
- Result: PASS / FAIL / BLOCKED / NOT RUN
- Evidence reference (sanitized):
- Known limitation / follow-up owner:

## Decision gate

VIRIFIXO should be presented as **ready for technical evaluation** only when a reviewer can build the source, install the identified artifact, reproduce the key workflows, inspect the API behavior, and trace every material claim to evidence. It should not be described as fully production-ready, independently security-certified, or forensically conclusive until the corresponding acceptance and external reviews are actually complete.
