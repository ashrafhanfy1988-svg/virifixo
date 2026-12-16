# VIRIFIXO — Evidence Register

**Snapshot date:** 16 December 2026  
**Rule:** Distinguish automated CI, source inspection, live service checks, and owner-reported physical-device results. They are not interchangeable.

## A. Current public product

| Evidence | Location | Status | What it proves |
|---|---|---|---|
| Public bilingual demo | https://ashrafhanfy1988-svg.github.io/virifixo/public/ | Available as published entry point; re-open before each buyer session | Reviewer can access the public web workspace |
| Public source | https://github.com/ashrafhanfy1988-svg/virifixo | Public repository; `main` source inspected 16 Dec 2026 | Current source, README, API implementation, privacy/terms text |
| Render health endpoint | https://virifixo-1.onrender.com/health | Historical owner-reported healthy check; fresh independent check required at demo time | Server readiness only when the endpoint responds successfully |
| YouTube Data API v3 | Backend source uses official API endpoint | Source-inspected; live check must be repeated | Public metadata retrieval path, not authenticity proof |

## B. Backend hardening and tests

| Evidence | Location | Status | What it proves |
|---|---|---|---|
| Isolated backend hardening PR | https://github.com/ashrafhanfy1988-svg/virifixo/pull/59 | Draft; not merged/deployed | Proposed server-side API key header, redirect rejection, safer upstream errors, strict URL parser |
| Backend CI | https://github.com/ashrafhanfy1988-svg/virifixo/actions/runs/49734127041 | Success on Node.js 20 and 22 | 25 automated tests passed on each runtime for the PR branch |
| Main backend version | `server.js` on `main` | 5.5 | Current public backend source; do not attribute PR #59 changes to production |

## C. Android preview and physical device

| Evidence | Location | Status | What it proves |
|---|---|---|---|
| Android API Preview PR | https://github.com/ashrafhanfy1988-svg/virifixo/pull/22 | Draft | Separate Android app using the existing `/api/verify` backend |
| Distinct connected preview PR | https://github.com/ashrafhanfy1988-svg/virifixo/pull/30 | Draft | Separate package identity to avoid app-name/package collision |
| Local SafeLink + QR Shield PR | https://github.com/ashrafhanfy1988-svg/virifixo/pull/57 | Draft; physical tests pending | Local URL-text and QR review prototype; not production security scanning |
| Latest SafeLink/QR CI build | https://github.com/ashrafhanfy1988-svg/virifixo/actions/runs/49734562313 | CI run #141 was in progress at snapshot creation; update this row only after final result | Source tests and Android APK build, if all jobs complete successfully |
| Owner-reported Galaxy A16 checks | Recorded in the project conversation, 14–15 Dec 2026 | Owner-reported | Three installed app variants opened; connected/API Preview returned YouTube metadata and playback worked |
| SafeLink / QR physical test | Not yet recorded | Pending | No device-level acceptance claim is made |
| Stable internal APK signing | `mobile/ANDROID_PERSISTENT_SIGNING.md` on the Android preview branch | Prepared locally; GitHub repository secrets were not yet confirmed | Existing APK update compatibility remains unverified |
| Play Store release | None | Not produced | No release-signed AAB/APK, Play Console submission, or public listing |

## D. Proposed / not implemented

| Item | Status | Buyer-facing treatment |
|---|---|---|
| Evidence Vault, case management, reviewer workflow, audit trail | Design proposal only | Describe only as a future architecture proposal |
| Deepfake/AI manipulation detector | Not implemented | Do not claim availability or accuracy |
| Original-source search / broad reverse-media search | Not implemented | Roadmap only |
| Malware reputation / antivirus / threat intelligence | Not implemented | Roadmap only; SafeLink/QR heuristics are not antivirus |
| Subscription, billing, enterprise accounts, SSO | Not implemented | No active commercial purchase flow |
| YouTube in-page button or official integration | Concept only; requires written platform approval | Do not imply official integration |

## E. Verification gaps before an external acquisition demonstration

- Recheck the public demo and Render health immediately before the session.
- Repeat a real video and channel API request and record response time.
- Capture exact build/version identifiers and API responses without exposing secrets.
- Finish Android QR/SafeLink tests on the Galaxy A16 using an APK with known signing identity.
- Complete a dependency/license inventory and a secret-handling review.
- Resolve the rate-limiting design only after Render ingress and instance topology are verified.
- Confirm IP ownership and transferability of all code, assets, domains, and third-party components.

**Do not mark an item PASS merely because a branch exists or CI compiled an APK.**
