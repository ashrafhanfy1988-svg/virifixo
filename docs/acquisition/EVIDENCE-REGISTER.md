# VIRIFIXO — Evidence Register

**Snapshot date:** 19 December 2026  
**Rule:** Distinguish automated CI, source inspection, live service checks, and owner-reported physical-device results. They are not interchangeable.

## A. Current public product

**Fresh independent recheck — 2 January 2027**
- GitHub Pages public UI fetch succeeded; source is labelled 6.0. The fetched copy still contains older investment/subscription language that should be removed before strategic outreach.
- Render desktop preview fetch succeeded and its copy more closely follows the evidence-first positioning.
- Render service `virifixo-1` is deployed from `main`; read-only Render logs show `VIRIFIXO API 5.5 listening on port 10000` and a live deployment.
- `https://virifixo-1.onrender.com/health` initially returned HTTP 503, then later returned `ok: true`, `status: ready`, version 5.5 (observed fetch latency 272 ms). This is a health/configuration pass only.
- The Render configuration contains the variable name `YOUTUBE_API_KEY`, but its value was not read. The health handler in current main returns 503 when its effective API key value is empty. Historical preview logs include both missing-key and invalid-key errors.
- The preview API health endpoint returned HTTP 503 in the independent check. No live YouTube video/channel request was run in this review; these remain required before a buyer demo.
- No Google Cloud project metadata was inspected. Project number `759531334926` is founder-supplied context only; this review does not establish that it is the sole project or the one attached to the deployed key.
- Full details: [Live recheck 2 January 2027](LIVE-RECHECK-2027-01-02.md).

## C. Backend hardening and tests

| Evidence | Location | Status | What it proves |
|---|---|---|---|
| Public bilingual demo | https://ashrafhanfy1988-svg.github.io/virifixo/public/ | Available as published entry point; re-open before each buyer session | Reviewer can access the public web workspace |
| Public source | https://github.com/ashrafhanfy1988-svg/virifixo | Public repository; `main` source inspected 16 Dec 2026 | Current source, README, API implementation, privacy/terms text |
| Render health endpoint | https://virifixo-1.onrender.com/health | Historical owner-reported healthy check; fresh independent check required at demo time | Server readiness only when the endpoint responds successfully |
| YouTube Data API v3 | Backend source uses official API endpoint | Source-inspected; live check must be repeated | Public metadata retrieval path, not authenticity proof |

## B. Backend hardening and tests

| Evidence | Location | Status | What it proves |
|---|---|---|---|
| Isolated backend hardening PR | https://github.com/ashrafhanfy1988-svg/virifixo/pull/59 | Draft; not merged/deployed | Proposed server-side API key header, redirect rejection, safer upstream errors, strict URL parser, privacy-enhanced embed URL alignment, npm lockfile and production dependency audit |
| Backend CI (initial suite) | https://github.com/ashrafhanfy1988-svg/virifixo/actions/runs/49734127041 | Success on Node.js 20 and 22 | 25 automated tests passed on each runtime for the earlier PR branch commit |
| Backend CI (latest hardened URL parser) | https://github.com/ashrafhanfy1988-svg/virifixo/actions/runs/49737137642 | Success on Node.js 20, 22, 24 and 26 | 26/26 tests passed on all four runtimes; npm audit reported 0 production vulnerabilities in all four jobs. Head: 0253595f6a9256b4982499711c4f3c359db736c0. Added exact-path rejection tests for youtu.be, Shorts, embed and live URLs. |
| Backend CI (final four-runtime suite) | https://github.com/ashrafhanfy1988-svg/virifixo/actions/runs/49735770330 | Success on Node.js 20, 22, 24 and 26 | 26/26 tests passed on all four runtimes; npm audit reported 0 production vulnerabilities on each job |
| Main backend version | `server.js` on `main` | 5.5 | Current public backend source; do not attribute PR #59 changes to production |

## D. Android preview and physical device

| Evidence | Location | Status | What it proves |
|---|---|---|---|
| Android API Preview PR | https://github.com/ashrafhanfy1988-svg/virifixo/pull/22 | Draft | Separate Android app using the existing `/api/verify` backend |
| Distinct connected preview PR | https://github.com/ashrafhanfy1988-svg/virifixo/pull/30 | Draft | Separate package identity to avoid app-name/package collision |
| Local SafeLink + QR Shield PR | https://github.com/ashrafhanfy1988-svg/virifixo/pull/57 | Draft; physical tests pending | Local URL-text and QR review prototype; not production security scanning |
| Latest SafeLink/QR CI build | https://github.com/ashrafhanfy1988-svg/virifixo/actions/runs/49734716637 | Run #142 passed on head commit f897225f67e5dd5528ff63c47c06ee1a6e60ef58 | 14 Android tests, 15 API integration assertions, EXIF parser tests, JavaScript checks, and Gradle debug APK build passed. Artifact ZIP SHA-256: 238db2e85efbb040f946a2e43571aa1e823e0b8f18f8d70a8f94a0eb76234f13; 4,401,447 bytes; expires 23 Dec 2026. It used a temporary runner signing key, not the persistent keystore. |
| Owner-reported Galaxy A16 checks | Founder confirmation recorded 1 January 2027; device identified as Samsung Galaxy A16, Android 16 | Owner-reported complete for installed version 1.2.0 (versionCode 3) | ADB connection, app launch/navigation, Analyze and Report, New Check/report isolation, QR Shield, SafeLink, YouTube, and local image/video checks were reported completed and working. This is founder-reported device evidence, not independently reproduced in this review. Exact APK SHA-256 and signing certificate are still required to bind the result to a distributable artifact |
| SafeLink / QR physical test | Founder confirmation recorded 1 January 2027 for installed version 1.2.0 | Owner-reported complete | SafeLink and QR Shield were reported tested and working on the Galaxy A16. Do not generalize beyond the exact installed build; record APK hash/signing identity before distributing |
| Stable internal APK signing | `mobile/ANDROID_PERSISTENT_SIGNING.md` on the Android preview branch | Owner-confirmed local PKCS12 keystore exists; all four GitHub Actions signing secrets were available and the CI APK signer matched the persistent certificate on 19 Dec 2026. | Earlier inspected phone APKs still have a different certificate. Do not update/overwrite the installed app; use the separate `com.virifixo.mobile.safetytest` package for side-by-side testing. |
| Play Store release | None | Not produced | No release-signed AAB/APK, Play Console submission, or public listing |

## E. Proposed / not implemented

| Item | Status | Buyer-facing treatment |
|---|---|---|
| Evidence Vault, case management, reviewer workflow, audit trail | Design proposal only | Describe only as a future architecture proposal |
| Deepfake/AI manipulation detector | Not implemented | Do not claim availability or accuracy |
| Original-source search / broad reverse-media search | Not implemented | Roadmap only |
| Malware reputation / antivirus / threat intelligence | Not implemented | Roadmap only; SafeLink/QR heuristics are not antivirus |
| Subscription, billing, enterprise accounts, SSO | Not implemented | No active commercial purchase flow |
| YouTube in-page button or official integration | Concept only; requires written platform approval | Do not imply official integration |

## F. Verification gaps before an external acquisition demonstration

- Recheck the public demo and Render health immediately before the session.
- Repeat a real video and channel API request and record response time.
- Capture exact build/version identifiers and API responses without exposing secrets.
- Finish Android QR/SafeLink tests on the Galaxy A16 using an APK with known signing identity.
- Complete a dependency/license inventory and a secret-handling review.
- Resolve the rate-limiting design only after Render ingress and instance topology are verified.
- Confirm IP ownership and transferability of all code, assets, domains, and third-party components.

**Do not mark an item PASS merely because a branch exists or CI compiled an APK.**

## G. Additional reconciliation findings

- Public UI at /public/ is version 6.0; its current demo engine and Render API are version 5.5. The repository root README still points to the older root 5.5 page.
- Current public frontend accepts youtube-nocookie.com but current main/server.js does not. PR #59 proposes an embed-only alignment; its Node.js CI matrix passed on 16 December 2026, but the change remains unmerged and not deployed.
- Current main has no dependency lockfile. PR #59 adds package-lock.json, npm ci, and an npm production dependency audit; its Node.js CI matrix passed on 16 December 2026 with zero reported production dependency vulnerabilities, but the change remains unmerged and not deployed.
- Published public/privacy-policy.html describes in-memory response handling, page-close/reload clearing, a maximum 30-day display period for an open report, and no complete YouTube results download/export. Older privacy drafts are stale.
- Published public/terms-of-service.html still says it is a general template requiring legal review.
- Browser Network-panel proof of local media handling, live deployment SHA parity, IP/contributor ownership, dependency license inventory, and a populated controlled data room remain open.
## H. Correspondence status (checked 16 December 2026)

- **YouTube API Services review:** the latest received message in the existing review thread is dated 10 December 2026, 17:14 UTC. YouTube said it would conduct the review based on the information provided and notify the owner if further information is needed or when the review is complete. No later YouTube response was found in the mailbox search. This is an acknowledgement, not approval.
- **Meta acquisition routing:** the owner sent an initial routing inquiry on 6 December and a follow-up on 14 December. No incoming Meta reply was found as of this check.
- **Other acquisition inquiries sent by the owner on 9 December:** ByteDance, SRMG, Sensika, Atheeb Group, Elm Investor Relations, sirar by stc, and SITE. No incoming company replies were found for these inquiries as of this check.
- **Adobe Content Authenticity Summit (separate from acquisition):** the organizer replied on 15 December that travel sponsorship was unavailable and provided an attendance form. The owner replied on 16 December asking about remote participation or a fully funded alternative. This is an event response, not an acquisition response.
- No new acquisition offer or outreach email was sent by the assistant. Continue monitoring only unless the owner explicitly approves new outreach.

- Final backend CI verification on 16 December: all four Node.js matrix jobs completed successfully on the latest PR #59 head (0253595f6a9256b4982499711c4f3c359db736c0); 26 tests passed and 0 failed in each job; production dependency audit returned zero vulnerabilities. Additional strict-path regression tests reject video URLs with extra path segments. These results apply only to the isolated draft PR branch, not current production main or Render deployment.

- **Android security regression expansion (16 December 2026):** PR #57 head advanced to `43a640c4cb3222a7a9eed06dc5e9c31b65041cd6`. Added tests for alternate numeric IPv4 / mapped IPv6 representations of private destinations in SafeLink and QR Shield, plus bitmap cleanup after oversized QR image rejection. GitHub Actions run #144 (`https://github.com/ashrafhanfy1988-svg/virifixo/actions/runs/49738021502`) completed successfully: all job steps passed, including Gradle debug APK build and artifact upload. Artifact `virifixo-android-debug`, ZIP size 4,401,446 bytes, SHA-256 `3dd12e8702e24df7d3b982d3187f83a328388d7ba74c2c3d1509b6e07d1cb74a`, artifact ID `16971033934`, expires 23 December 2026 06:49:50 UTC. Log inspection confirms all four persistent signing secrets were empty; the workflow warned that the APK uses a temporary runner debug key and may not update an existing installation. Do not install it over the existing phone app. This is CI build/test evidence only; physical Galaxy A16 tests for SafeLink, QR decoding, offline behavior, and bilingual UI remain pending. PR #57 remains draft, unmerged, and undeployed; production and YouTube review posture are unchanged.


- **Android SafeLink/QR regression run #146 (16 December 2026):** latest PR #57 head `b546b125cac7a0fafcf4c35e89786359d38631ee`. GitHub Actions run https://github.com/ashrafhanfy1988-svg/virifixo/actions/runs/49757165665 completed successfully. The Android Node test suite reports 18 tests passed, 0 failed, including successful QR image decoding with bounded/deduplicated payloads and bitmap cleanup after both success and decoder failure. EXIF parser tests passed; JavaScript syntax, API integration assertions, native Android project generation, Gradle debug APK build, and artifact upload also passed. Artifact `virifixo-android-debug`, ID `16979317267`, ZIP size 4,401,449 bytes, expires 23 December 2026 08:51:03 UTC. **Signing remains temporary:** all four persistent signing secrets were empty and the workflow explicitly warned that this APK may not update an existing installation. No APK installation or physical Galaxy A16 SafeLink/QR test is evidenced by this run. PR #57 remains draft, unmerged, and undeployed; production and YouTube review posture are unchanged.


- **Backend redirect integration test added (16 December 2026):** isolated PR #59 branch commit `1b23cd1ef707a66716bf424c606b48fff21dd17e` adds a local HTTP 302 integration test using native Node.js fetch. It asserts the redirect target is not contacted, the API returns a controlled 502, and the dummy key / redirect path are not exposed. This exact commit has **no recorded Actions result yet**; the earlier 26/26 four-runtime results apply to the previous head only. No live YouTube request or production credential is used.
- **Android signing clarification (16 December 2026):** the owner already has a verified local PKCS12 keystore with alias `virifixo-debug`; no replacement key should be created. The private certificate fingerprint is known from the owner's local verification and is intentionally not copied into this public evidence register. All four GitHub Actions signing secrets remain unconfigured. Earlier comparison found none of the five inspected APKs matched this keystore fingerprint, so no update compatibility is claimed. Do not uninstall or overwrite working phone apps.


- **Backend redirect CI completed (16 December 2026):** PR #59 commit `1b23cd1ef707a66716bf424c606b48fff21dd17e` passed both push run #23 (`49761059572`) and pull-request run #24 (`49761070997`). All four Node.js matrix jobs (20/22/24/26) completed successfully. The local HTTP 302 regression passed in every job; Node 24 and 26 explicitly report 27 tests passed and 0 failed, and Node 20/22 also report the redirect test passed with the test step successful. Production dependency audit reported 0 vulnerabilities in each job. This change remains isolated in draft PR #59 and is not deployed to Render or production.


- **Android SafeLink/QR follow-up CI run #147 (16 December 2026):** PR #57 validation run https://github.com/ashrafhanfy1988-svg/virifixo/actions/runs/49761388558 completed successfully after the persistent-signing documentation update. The workflow reports 18 Android Node tests passed, 15 base API integration assertions plus stale-response/privacy/player-reset checks passed, EXIF parser tests passed, and native Android generation / Gradle debug APK build / artifact upload succeeded. Artifact `virifixo-android-debug`, ID `16980123487`, ZIP size 4,401,458 bytes, SHA-256 `86c587115e56b79186c0aa6c734b009179ff2530b52f333b064bd5b45d2265c6`. The log confirms all persistent signing secrets remain empty; this APK uses a temporary runner key and must not be installed over existing apps. No physical Galaxy A16 acceptance is established. Non-blocking SDK Manager, Gradle, and GitHub artifact-action runtime deprecation warnings were recorded. PR #57 remains draft and undeployed.


- **Physical-device basic app acceptance (17 December 2026):** the owner connected a Samsung Galaxy A16 (SM-A165F, Android 16) through ADB and confirmed that the installed primary VIRIFIXO app opened and its tested functions worked as expected. The ADB device was reported as `R58Y90JJDHM device`. This is owner-reported hands-on device evidence, not an independently captured test log. The exact installed APK filename, SHA-256, package signing-certificate fingerprint, and a step-by-step test matrix were not recorded in this evidence entry; therefore this does **not** establish release-signing continuity, Play Store readiness, SafeLink/QR acceptance, or compatibility of a newly built APK. Preserve the working installation; do not uninstall or overwrite it. No public site, production API, Render/Cloudflare configuration, Google Cloud project, or YouTube review setting was changed during this device check.


## H. Android signing revalidation and Watch Before You Trust proposal — 19 December 2026

- **PR #57 run #209:** https://github.com/ashrafhanfy1988-svg/virifixo/actions/runs/50446808033 — JavaScript syntax, API integration, URL parser regression, EXIF parser, native project generation, and Gradle debug APK compilation all passed. The workflow failed at the APK signer comparison because the signer SHA-256 extraction returned an empty value. Artifact upload was skipped. No APK from this run is available for installation.
- **Signer-check follow-up:** commit `4c72ecc04282ac31f65b84740624d06f5f7964cf` updates the workflow to capture both stdout and stderr and normalize the certificate digest before comparison. New PR validation run #210 (`50447554556`) was queued on 19 December 2026; its result must be checked before marking the signer check passed.
- **Physical-device status:** no new Galaxy A16 acceptance is claimed for the Settings, report, SafeLink, QR, or new viewing workflow. Do not install an artifact until the signature, package ID, and exact APK hash are verified and compared with the installed app.
- **Watch Before You Trust:** proposed workflow and acceptance criteria are documented in `docs/acquisition/WATCH-BEFORE-TRUST-PRODUCT-SPEC.md`. It is a product specification only; exact-video identification, evidence-backed analysis, consent-gated official embedded playback, and structured user reporting are not yet represented as completed features.
- No public website, production API, Render, Cloudflare, Google Cloud, YouTube API review configuration, or release deployment was changed. No external acquisition outreach was sent.


## I. Android debug APK — successful signer verification and artifact — 19 December 2026

- **Run #210:** https://github.com/ashrafhanfy1988-svg/virifixo/actions/runs/50447554556 completed successfully. JavaScript syntax, API integration, Android URL parser regression, JPEG EXIF parser, native project generation, Gradle debug build, signing report, persistent-keystore signer comparison, and artifact upload all passed.
- **Artifact:** `virifixo-android-debug.zip`, GitHub artifact ID `17292667961`, 4,407,120 bytes, artifact SHA-256 `3117a5bddc8a0d37c41bf4654edbd5884ed4595ff5a04a91b71d4f7e462ac5b9`.
- **Extracted APK:** `app-debug.apk`, 4,778,227 bytes, locally computed SHA-256 `3eaad9fb102062cf16bf1442011a97fe013e56f880fb283b06519e14267c9107`.
- **Signer:** CI compared the APK signer against the persistent debug keystore alias and confirmed matching SHA-256 certificate fingerprint `01efc3a7426f361c7c1e880d26beb98e22e77f627e4e7c05b792c0834c5823d1`.
- **Qualification:** This is a debug/internal testing APK, not a Play Store release. Physical Galaxy A16 installation and acceptance testing are still outstanding. The GitHub artifact retention is seven days from upload.
- No production/public website, API, Render, Cloudflare, Google Cloud, YouTube API review configuration, or release deployment was changed. No external outreach was sent.


## J. Latest review — 19 December 2026

- **Android debug signing verification — PR #57 run #210:** successful. The exact run verified JavaScript syntax, API integration, Android URL parser regression, JPEG EXIF parser, native project generation, Gradle debug build, persistent-keystore signer comparison, and artifact upload. Artifact ID `17292667961`; ZIP SHA-256 `3117a5bddc8a0d37c41bf4654edbd5884ed4595ff5a04a91b71d4f7e462ac5b9`. The extracted APK SHA-256 recorded by the owner is `3eaad9fb102062cf16bf1442011a97fe013e56f880fb283b06519e14267c9107`. CI verified the persistent internal debug certificate. This is not a Play Store release and does not by itself prove installation or feature acceptance on the Galaxy A16.
- **Pre-playback protection draft — PR #61:** open and draft; head commit `fc9537e915cdf1e3b88f809a748c1506d5e72bdb`; 10 files changed. The draft implements evidence-gated warning presentation and QR coverage-disclosure regression assertions. It explicitly has no connected antivirus or threat-intelligence provider; URL/QR heuristics are not confirmed threat verdicts. A fresh GitHub Actions lookup for this exact head returned no `pull_request` or `push` workflow runs. Therefore no CI pass is claimed for this commit.
- **Acquisition dossier PR #60:** remains open and draft, documentation-only under `docs/acquisition/`; no external outreach is authorized or represented as sent. The dossier index formatting was corrected so the Watch Before You Trust specification is a valid fourth link, and the snapshot date was refreshed.
- **Watch Before You Trust:** remains a proposed product specification, not an implemented feature. Exact-video identity binding, evidence-backed classifications, consent-gated playback, and structured reporting still require implementation and acceptance tests.
- **No production/public website, Render, Cloudflare, Google Cloud, YouTube API review configuration, release deployment, or external acquisition outreach was changed or performed during this update.


## K. Latest engineering and correspondence update — 19 December 2026

### Android report, WebView security, and local URL/QR review

- **PR #63:** https://github.com/ashrafhanfy1988-svg/virifixo/pull/63 remains draft and is stacked on PR #57. GitHub Actions run #50467415522 completed successfully on the current runtime code. The run passed 22 mobile regression tests, API integration assertions, EXIF parser tests, strict CSP checks, mobile dependency audit (0 vulnerabilities), native Android generation, Gradle debug APK build, package/app-label verification, persistent-keystore signer comparison, and artifact upload.
- **PR #63 artifact:** ID 17301557240; ZIP SHA-256 c661be6ce16e5e1ebe20416de00340f59107f6da48b98276854b7b04f3879276; expires 26 December 2026. Extracted APK package com.virifixo.mobile.apipreview, label VIRIFIXO API Preview; size 4,786,949 bytes; SHA-256 1c5e1965c0dc85a86d5ae9b4952b97f2f8cffadff84999661d260ccdb40609e5. CI signer SHA-256 01efc3a7426f361c7c1e880d26beb98e22e77f627e4e7c05b792c0834c5823d1 matches the configured persistent CI keystore.
- The built APK was inspected and contains local app.js (no inline script tag), script-src 'self' CSP, Render-only API connection, YouTube-only frame allowlist, explicit cleartext/mixed-content disabled settings, optional local report and video details, and direct YouTube playback without a report gate. SafeLink/QR assets include reserved-host and protocol-mismatched-port hardening.
- This is a debug APK and has not been installed on the Galaxy A16. Its package ID is the same as the earlier API Preview app, and the existing phone installation's certificate differs; do not install it over the working app.

### Side-by-side physical-device test

- **PR #64:** https://github.com/ashrafhanfy1988-svg/virifixo/pull/64 is a separate test-only package, com.virifixo.mobile.safetytest / VIRIFIXO Safety Test, based on the latest PR #63 code. It includes a guarded Windows installer that checks package identity, signer, and the presence of the existing app before installing only the separate test package.
- GitHub Actions run #50468387121 completed successfully: 22 mobile regression tests, API integration assertions, EXIF tests, mobile npm audit (0 vulnerabilities), Android Gradle build, manifest/package check, persistent-keystore signer comparison, and artifact upload passed. Artifact ID 17301519801; ZIP SHA-256 cf46ea8c71f079a44837451fc420b2002b084ab1a9f5bd19ea41c133225c459c; APK package com.virifixo.mobile.safetytest / VIRIFIXO Safety Test; APK SHA-256 3c950ce3e9b5188f148322d88e3ad090795fc3b1f3fc4789927553c13d89ed72; signer SHA-256 01efc3a7426f361c7c1e880d26beb98e22e77f627e4e7c05b792c0834c5823d1. Windows PowerShell parser workflow #50468387171 also passed. The installer itself was not executed against a physical device. No Galaxy A16 installation or acceptance test has been recorded.
- No physical-device installation or acceptance test of the new report, CSP, SafeLink, or QR changes has been recorded. The earlier owner-reported basic app acceptance from 17 December remains valid only for the earlier installed app and earlier tested functions.

### Optional URL reputation backend

- **PR #65:** https://github.com/ashrafhanfy1988-svg/virifixo/pull/65 is a draft branch stacked on backend hardening PR #59. GitHub Actions run #50466380262 passed 59/59 automated tests on Node.js 20, 22, 24, and 26, plus syntax validation and production dependency audit.
- The branch adds a dormant, consent-gated Google Web Risk Lookup API adapter for external URL reputation only. It requires consent: true and server-side GOOGLE_WEBRISK_API_KEY; it strips query strings/fragments, rejects local/IP/YouTube destinations, applies a 20-per-minute / 100-per-day per-process cap, and exposes only a generic advisory status rather than raw threat-list data.
- No Web Risk key was created or configured, no live provider request was made, no billing was enabled, and no production service was deployed. The Android consent UI and privacy disclosure are not yet implemented. This is not antivirus or file/device malware scanning.

### Commercial and acquisition preparation

- **PR #62:** https://github.com/ashrafhanfy1988-svg/virifixo/pull/62 remains draft and contains the OpenAI/Adobe/NVIDIA/Meta/Microsoft/Reuters/Getty strategic target map, English-only outreach drafts, official contact-route register, transaction structure options, one-page acquisition brief, internal founder profile and one-page CV. It also includes a research-only local C2PA integration plan using the current CAI browser SDK and an Adobe CAI technical-referral email draft. No SDK is installed and no email or form has been sent by the assistant.
- **PR #61** was closed as superseded by PR #63. PR #60 remains the buyer technical due-diligence dossier and now links to PR #62 for commercial strategy.
- Gmail recheck on 19 December found no new YouTube API Services response after the 10 December acknowledgement, and no later company reply mentioning VIRIFIXO after 16 December. This is not an approval or rejection.
- Adobe CAI correspondence: the organizer confirmed no travel sponsorship for the free March 2027 Summit; morning sessions will be recorded on the CAI YouTube channel, while afternoon breakouts will not. An existing CAI community contact has replied, but this is not an acquisition or corporate-development contact.
- No new acquisition offer, outbound email, or form submission was made by the assistant.

### Release boundary

- Current public backend on main remains version 5.5. Backend hardening PR #59 proposes version 5.6; PR #65 proposes version 5.7 on top of #59. None is merged or deployed.
- PRs #57, #63, #64, #65, and #62 remain drafts/unmerged. No public website, Render, Cloudflare, Google Cloud, YouTube API review setting, billing, or release deployment was changed.
- Full antivirus, device-wide protection, account-compromise detection, universal deepfake detection, and live threat-intelligence coverage remain unimplemented.
- The next physical-device acceptance step must use the side-by-side package only; do not uninstall or overwrite the existing working app.


### Android 1.2.3 + local C2PA candidate — 2 January 2027

- **Authoritative Android C2PA candidate — draft PR #154:** https://github.com/ashrafhanfy1988-svg/virifixo/pull/154, branch `fix/mobile-lockfile-candidate-current-run-2027-01-02`, base `fix/report-user-questions-2027-01-01`; open/draft, not merged. It includes the C2PA app integration, committed npm lockfile, `npm ci` workflow, runtime fixtures and the latest media-report isolation guard. PR #149 was closed as superseded without merging.
- **Android CI run #1220:** successful. Candidate identity Android 1.2.3 / versionCode 6; APK 8,645,982 bytes; candidate APK SHA-256 `93224f77e7b0a7bb9047504587023fdbdc4ad0a0487f9da4bd6018be65444d5a`. Persistent signing-certificate comparison passed. Internal debug artifact only; artifact ID 18446445568, expires 9 January 2027.
- **C2PA runtime validation:** four official fixtures (no manifest, valid JPEG integrity, invalid JPEG signature, valid MP4 integrity) returned expected outcomes in the separate browser-runtime workflow. Local SDK/worker/WASM bundle; remote manifest fetch, OCSP and signer-trust checks disabled. This validates selected manifest-integrity cases only; it does not prove publisher identity, scene truth, AI generation, or malware safety.
- **Physical device:** founder reports 1.2.0 / versionCode 3 completed on Samsung Galaxy A16, including app navigation, report isolation, SafeLink, QR Shield, YouTube and local image/video tests. This is not an independent 1.2.3 device acceptance result.
- **Still open for 1.2.3:** Galaxy A16 install and performance, C2PA on-device behavior, Arabic/English visual review, PDF save/reopen. Do not claim 1.2.3 is device-accepted or production-ready.
- **Release boundary:** PR #154 remains draft and unmerged; no production deployment, `main` merge, YouTube API change, or external communication was made.


## L. Report and export verification — 2 January 2027

- **Android report regression CI — PR #142:** GitHub Actions run [#1115](https://github.com/ashrafhanfy1988-svg/virifixo/actions/runs/53089634260) completed successfully on commit `ae8d7c3cb32c3d6f4de1da662466984fe147780a`. The workflow log records 50 mobile tests passed and 0 failed. Relevant assertions cover three-category summary cards, honest unknown/unperformed states, report outcome/next action/ID/timestamp, result-driven status colors, gating report actions until a result exists, language-aware RTL/LTR print action, report isolation, and local SafeLink/QR review states. The CI build identity in this run was version 1.2.0 / versionCode 3. These are automated regression assertions, not a completed PDF save/reopen test on the Galaxy A16.
- **Native PDF export candidate — PR #154:** source inspection confirms a generated Android WebView + PrintManager path, A4 print attributes, and explicit success/failure/cancel handling. The bridge is generated by `mobile/scripts/configure-android-native.mjs` during CI rather than committed as a static Java source file. Latest Android build [#1261](https://github.com/ashrafhanfy1988-svg/virifixo/actions/runs/53258618408) passed 105 Node tests, 11 C2PA tests, compilation, package identity and persistent signing-certificate checks. This is not end-to-end PDF proof: the system print UI, saved PDF contents, file reopening, and Arabic/English pagination still require physical-device acceptance.
- **Report trust boundary:** current evidence supports honest “not verified / not performed” states for unavailable checks. No full antivirus engine, malware scan of local media, or validated AI-generated/manipulated media detector is evidenced. C2PA checks are provenance-manifest integrity checks only and must not be presented as an AI detector, malware scan, proof of publisher identity, or proof that depicted events are true.
- **Next acceptance evidence required:** on the Galaxy A16, create separate reports for a local image, local video, YouTube item, SafeLink URL, and QR image; verify each New Check removes unrelated prior results; save a PDF from each applicable report, reopen it from device storage, and inspect Arabic RTL and English LTR output. Capture only pass/fail, app version, APK SHA-256 and signer fingerprint; do not capture private media or credentials.
- **Release boundary:** PRs #142 and #149 remain draft/unmerged. No production deployment, main-branch change, YouTube API credential change, or external communication was made by this report verification.

- **Test-depth qualification:** PR #142's `mobile/scripts/report-export.test.mjs` uses Node.js assertions against source/HTML patterns (including regex checks for the print button, `window.print()`, and RTL/LTR CSS). The 50-test workflow pass is useful regression evidence for source-level behavior, but it does not instantiate an Android WebView, invoke the Android system PrintManager UI, save a PDF, reopen it, or inspect rendered pages. Consolidated PR #154 calls `window.VIRIFIXOAndroid.printReport(...)` and generates the Android native bridge via `mobile/scripts/configure-android-native.mjs`; its CI compiles and verifies the bridge source, but does not prove on-device printing. Treat PDF export as implementation/CI-checked, not end-to-end validated, until the physical-device save/reopen test is recorded.


## M. Candidate report-export implementation and evidence reconciliation — 2 January 2027

- Inspected `mobile/scripts/configure-android-native.mjs` on Android 1.2.3 integration candidate commit `b2179ee1e4be1e3eed890be82c0918eeccfb086f`. It generates the native `VIRIFIXOAndroid.printReport` JavaScript bridge, creates a separate WebView for the report, invokes Android `PrintManager` with A4 attributes, and reports success only when the Android `PrintJob` reports completed; failed/cancelled jobs are reported as unsuccessful. This is source inspection plus successful compilation, not proof that the system Save-as-PDF destination works correctly on the Galaxy A16 or that the saved file can be reopened.
- The same script's report print path is separate from the text-save SAF flow. The report HTML escapes inserted text and declares the selected language and direction. Physical-device PDF rendering, page breaks, Arabic glyph shaping, long-report pagination, save/reopen and file-content verification remain untested.
- **Historical pre-correction Android CI run #1222:** [workflow run](https://github.com/ashrafhanfy1988-svg/virifixo/actions/runs/53254271332), source commit `b2179ee1e4be1e3eed890be82c0918eeccfb086f`, Android 1.2.3 / versionCode 6. The job completed 102 Node tests and 9 dedicated C2PA tests with zero failures in both suites, passed EXIF parser checks, package/version checks, APK size checks and persistent signer verification.
- **Historical run #1222 APK:** 8,647,254 bytes; APK SHA-256 `96e63177adaca9e93491b083b3418b3ae952ccf506c40c807e470b3bb1c04283`. Persistent signer certificate SHA-256 `01efc3a7426f361c7c1e880d26beb98e22e77f627e4e7c05b792c0834c5823d1` matched. Internal debug artifact ID `18448440470`; [artifact page](https://github.com/ashrafhanfy1988-svg/virifixo/actions/runs/53254271332/artifacts/18448440470). Uploaded ZIP SHA-256 `7e85b15a74b962a560b3a0a0741af57201bab7ea31e577df89d49e1932f66663`.
- Runs #1220, #1221 and #1222 produced the same APK size, APK SHA-256 and persistent signer. These are historical pre-video-wording-correction artifacts; use run #1241 or #1242 for the current source and committed lockfile.
- README reconciliation completed on PR #149 branch: commit `b2179ee1e4be1e3eed890be82c0918eeccfb086f` removes the obsolete five-frame claim, records that frame extraction/sampling/thumbnails are removed from the media flow, and corrects branch identity and test totals. Follow-up README-only commit `9ff7961b59a44954eb0993934e9917a6ff544da6` corrects the candidate provenance sentence to identify source commit `b2179ee1e4be1e3eed890be82c0918eeccfb086f` and verified run #1222. It does not change application source; run #1222 was the verified artifact at that earlier point, and has since been superseded by current-source runs #1237, #1241 and #1242.
- **Cross-feature asynchronous report isolation — verified in PR #154:** media/C2PA, QR-image hashing, QR-image decoding, YouTube metadata requests and native PDF completion callbacks now capture and validate the active report ID. Changing the selected QR image also invalidates an in-flight scan and clears the prior report; overlapping PDF render/print jobs are rejected. [C2PA runtime run #42](https://github.com/ashrafhanfy1988-svg/virifixo/actions/runs/53259426269) passed all four official C2PA fixtures and five delayed-result browser race scenarios, including media, QR hash, QR decode/selection change, YouTube and PDF callbacks. Android run #1271 passed the corresponding source and regression tests.
- **Lockfile committed and deterministic build verified — PR #154:** `mobile/package-lock.json` is committed at `f081ef1f1395dff140bdd2dc96350823ec3f2752` (lockfile v3, 128 package entries, 57,372 bytes; blob SHA `7a254d9265e98fdd42ba47e8cea8ba1db730ff91`). Android CI uses the committed file with `npm ci --no-audit --no-fund` only. Final report-scoped PDF candidate [run #1271](https://github.com/ashrafhanfy1988-svg/virifixo/actions/runs/53259783586) passed 106 Node tests and 11 C2PA tests with zero failures, `npm ci`, EXIF checks, dependency audit, APK build, package/version/size checks and persistent signer verification. APK size 8,648,082 bytes; SHA-256 `48ec08555817e172e6fe9f022e6282794a896bc09c1a411a9fc1bc47496fe889`; signer fingerprint matched `01efc3a7426f361c7c1e880d26beb98e22e77f627e4e7c05b792c0834c5823d1`. [APK artifact #18450776141](https://github.com/ashrafhanfy1988-svg/virifixo/actions/runs/53259783586/artifacts/18450776141) was downloaded and independently hash-checked. [C2PA runtime run #42](https://github.com/ashrafhanfy1988-svg/virifixo/actions/runs/53259426269) passed the four official samples and five cross-feature delayed-result race tests.
- **Earlier candidate builds — runs #1252/#1253:** these validated the media-report race fix before QR image selection cancellation and the YouTube/QR cross-feature guards. They are retained as historical evidence; run #1261 is the current authoritative candidate.
- **Earlier repeat committed-lockfile builds — runs #1243/#1244:** both validated the lockfile and reproduced the pre-race-fix APK hash `1c48b5e015d181c1ad645cc4c6b2ed472b19a58fc8c2caa06465deeab205a7dc`. They are retained as historical reproducibility evidence; run #1261 is the authoritative current APK after all cross-feature isolation fixes.
- **Historical lockfile validation — superseded PR #152:** Android CI run #1228 generated lockfile v3 with 128 package entries and validated `npm ci`; artifact #18448026794 is retained as historical evidence. PR #152 was closed as superseded by PR #154, which committed the lockfile and completed committed-lockfile CI runs #1241 and #1242.
- **Remaining release gaps:** no physical-device acceptance for Android 1.2.3 or end-to-end PDF Save/reopen is claimed. The 1.2.3 candidate must be installed only as an update to the existing package after verifying the exact signer, and tested on the Galaxy A16. The previous 1.2.0 owner-reported device tests do not certify this candidate.
- No production deployment, main-branch change, YouTube API credential/configuration change, or external communication was made during this reconciliation.

- **Latest report-focused Android candidate — PR #154, run #1280:** source commit `fdcee0dbc2938eea03a63c820a3cdebc70139534`, Android 1.2.3 / versionCode 6. CI passed 107 Node tests and 12 C2PA tests with zero failures, EXIF checks, dependency audit, package/version/size validation and persistent signer verification. APK size 8,648,262 bytes; SHA-256 `87faf96f7e47a10baf3e3746e743aedaf498a33c460442a9b8bfc52529a15075`; persistent signer SHA-256 `01efc3a7426f361c7c1e880d26beb98e22e77f627e4e7c05b792c0834c5823d1` matched. [Artifact #18451047112](https://github.com/ashrafhanfy1988-svg/virifixo/actions/runs/53262235219/artifacts/18451047112) was downloaded and independently hash-checked. Documentation-only repeat build [run #1283](https://github.com/ashrafhanfy1988-svg/virifixo/actions/runs/53262744363) produced a byte-identical APK; [artifact #18450454653](https://github.com/ashrafhanfy1988-svg/virifixo/actions/runs/53262744363/artifacts/18450454653) was independently extracted and compared byte-for-byte. The first-screen report explicitly presents image/video, AI/deepfake, malware, link/QR/phishing, hacker/intrusion and source states; QR decode-only is distinguished from destination review. No antivirus, AI-forensic or device/account intrusion engine is integrated, and the report must continue to label these as not scanned/not verified/not checked. [C2PA runtime run #49](https://github.com/ashrafhanfy1988-svg/virifixo/actions/runs/53262655977) passed four official fixtures and five browser race tests, plus a real browser first-screen report test for local image, SafeLink, QR decode-only, malware/intrusion states, and Arabic/English rendering; remote manifest, trust and OCSP lookups were disabled. Physical Galaxy A16 acceptance and PDF save/reopen remain outstanding; no production deployment or merge is authorized.
