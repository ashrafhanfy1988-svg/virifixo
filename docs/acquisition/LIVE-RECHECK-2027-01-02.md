# VIRIFIXO — Live Recheck (2 January 2027)

**Purpose:** Record an independent read-only check of the currently published demo and configured API endpoint before any strategic demonstration.

**Change boundary:** Documentation only on `acquisition/live-recheck-2027-01-02`. No changes to `main`, product code, deployments, Render environment variables, Google Cloud, YouTube API credentials/quota/review, or external communications.

## Observed results

| Surface | Observation | Result / implication |
|---|---|---|
| Public GitHub Pages demo | `https://ashrafhanfy1988-svg.github.io/virifixo/public/` returned title `VIRIFIXO 6.0 | Bilingual Media Verification`. The extracted page still contains older copy about seeking investment, subscriptions, and broad “advanced media verification” positioning. | Reachable in the read-only fetch; copy is not yet aligned with the concise evidence-first buyer positioning. |
| Render desktop preview | `https://virifixo-desktop-preview.onrender.com/` returned title `VIRIFIXO 6.0 | Bilingual Media Verification`. The extracted page leads with “Evidence, not assumptions”, explains performed/not-performed checks, and labels AI analysis and security scanning as future development. | Reachable in the read-only fetch; closer to the intended buyer-facing positioning. |
| Render API health | Initial check returned HTTP **503**. A fresh recheck later on 2 January 2027 returned `{"ok":true,"service":"VIRIFIXO API","status":"ready","version":"5.5","provider":"YouTube Data API v3"}` (HTTP success; observed fetch latency 272 ms). | The health gate recovered during this review. This confirms configuration readiness only; a real video request and a channel request are still required before claiming the YouTube workflow passed. |
| Frontend API configuration | The inspected `main/public/index.html` and `main/index.html` both point to `https://virifixo-1.onrender.com`. The public page source hash for `public/index.html` is `558847b1f28cd92b0a2c3dc7500f14355e7c499e`. | The public frontend is configured to use the endpoint that returned 503. |
| Backend source and Render configuration | `main/server.js` (SHA `3ac5f3c37b7781a056b5c14985cde8d43a95395b`) reports API version 5.5 and returns 503 from `/health` when `YOUTUBE_API_KEY` is empty. Render's key-name-only inspection confirms that a variable with this name exists on both `virifixo-1` and `virifixo-preview-api`; values were not requested or exposed. Both API endpoints initially returned HTTP 503; the primary endpoint later recovered to `ready`, while no equivalent successful preview health response has yet been recorded. | The primary service now passes its health/configuration gate. The exact secret value remains uninspected. Historical preview API logs on 26 December record both missing-key and invalid-key errors. Do not copy, expose, or change credentials without explicit owner action. |

## Important product and release boundaries

- Public web source identifies UI version 6.0; backend source identifies API version 5.5. Keep these version labels distinct and verify the live service immediately before a demonstration.
- Public YouTube metadata is not a malware scan, AI/deepfake detector, proof of authorship, or authenticity verification.
- Local EXIF and SHA-256 are supporting observations only.
- AI-generated/manipulated-media detection and antivirus scanning are not implemented as validated engines.
- SafeLink URL-text heuristics and QR payload review in Android preview branches are not DNS, redirect, destination-page, or malware scanning.
- A no-match or absence of indicators is not a safety clearance.
- Android physical-device evidence applies only to the exact APK/version/hash tested. CI success does not establish Galaxy A16 acceptance for a newer APK.
- PR #142 remains draft; its print / Save as PDF path still requires Samsung Galaxy A16 confirmation.
- PR #139 remains draft; Code 6 / version 1.2.3 device installation and regression testing are pending, and its Cloudflare candidate was reported as not deployed.
- PR #141 remains draft and its optional external reputation lookup is not deployed or runtime-validated.

## Release-to-introductory-discussion blockers

1. Restore/confirm the existing Render API configuration through the authorized service owner; do not change YouTube API settings or credentials as part of this review.
2. After the health endpoint is healthy, perform one real public video request and one channel request; retain sanitized evidence and timestamps.
3. Align the public GitHub Pages page copy with the evidence-first preview, removing outdated investment/subscription language and avoiding “advanced verification” overstatement. This requires a separately reviewed product change and deployment approval.
4. Select the exact Android APK for demonstration and tie all device-test claims to its package ID, version, versionCode, signing certificate, and SHA-256.
5. Confirm report isolation and PDF/print output on the Samsung Galaxy A16 for the exact APK if PDF is included in the demonstration.
6. Review the English one-pager and deck against the verified capability boundaries and current demo links.
7. Obtain the founder's final approval of the recipient list and exact message text before any outreach.

## Project number note

The number `759531334926` was supplied by the founder in conversation. This repository inspection did not locate that number in the searched repository code/docs, and no Google Cloud project metadata was accessed. Therefore this review does **not** establish that it is the only Google Cloud project number, nor that it is the project currently attached to the deployed YouTube API key.

## Validation method and limitations

- Read-only page fetches were performed for the public GitHub Pages demo, Render desktop preview, and Render `/health` endpoint.
- GitHub source files were inspected on `main` and `acquisition/readiness-closeout-2027-01-01`.
- No YouTube video or channel verification request was submitted; the health endpoint recovered, but this review did not exercise `/api/verify`.
- No phone, local APK, local ZIP, Google Cloud console, or private environment-variable values were accessed. Render service metadata, deployment status, environment-variable names only, and non-secret application logs were inspected read-only.
- No production or external state was changed.


## Addendum — Android 1.2.3 / C2PA candidate recheck (2 January 2027)

A later read-only GitHub recheck found a newer, separate Android candidate:

- Draft PR #149: https://github.com/ashrafhanfy1988-svg/virifixo/pull/149, branch `integration/c2pa-android-1.2.3-2027-01-02`, based on `fix/report-user-questions-2027-01-01`; it remains open/draft and is not merged to main.
- Android CI run #1220 completed successfully (2 January 2027). It built Android **1.2.3 / versionCode 6**, recorded APK size **8,645,982 bytes**, and passed the persistent signing-certificate comparison. The CI run uploaded an internal debug artifact; the artifact is temporary and expires 9 January 2027.
- Candidate APK SHA-256 recorded in PR #149: `93224f77e7b0a7bb9047504587023fdbdc4ad0a0487f9da4bd6018be65444d5a`.
- The local C2PA reader is experimental. A separate browser-runtime workflow tested four official fixtures (no manifest, valid JPEG manifest/signature integrity, invalid signature, valid MP4 manifest/signature integrity) and reported expected outcomes. Remote manifest fetching, OCSP lookups and signer-trust checks are disabled. This is manifest-integrity evidence, not proof of creator identity or scene truth, and not an AI detector or malware scanner.
- The founder reports that Samsung Galaxy A16 tests on installed **1.2.0 / versionCode 3** are complete, including navigation, report isolation, SafeLink, QR Shield, YouTube and local image/video workflows. This is founder-reported acceptance for 1.2.0, not independent device acceptance for 1.2.3.
- 1.2.3 physical-device installation/performance, Arabic/English review, C2PA on-device behavior, and PDF Save/reopen acceptance remain pending. Do not replace the working 1.2.0 installation until the 1.2.3 signer identity is independently matched on-device and the founder approves.

This addendum supersedes earlier statements in this report that Android 1.2.3 / Code 6 had not yet reached a successful CI build. It does not change the production/main release status or the YouTube API boundary.

## Superseding addendum — final Android report candidate (2 January 2027)

This section supersedes the earlier Android candidate references to PR #149 / run #1220 above. The consolidated current candidate is:

- Draft PR #154: https://github.com/ashrafhanfy1988-svg/virifixo/pull/154 (branch `fix/mobile-lockfile-candidate-current-run-2027-01-02`); open, draft and unmerged. PR #151 remains the separate documentation-only acquisition-readiness draft.
- Latest source-changing Android candidate build: [run #1280](https://github.com/ashrafhanfy1988-svg/virifixo/actions/runs/53262235219), source commit `fdcee0dbc2938eea03a63c820a3cdebc70139534`, Android 1.2.3 / versionCode 6, package `com.virifixo.mobile.safetytest`. It passed 107 Node tests and 12 C2PA tests with zero failures, dependency audit, EXIF, package/version/size and persistent signer checks.
- APK size: 8,648,262 bytes. APK SHA-256: `87faf96f7e47a10baf3e3746e743aedaf498a33c460442a9b8bfc52529a15075`. Signer certificate SHA-256: `01efc3a7426f361c7c1e880d26beb98e22e77f627e4e7c05b792c0834c5823d1`. [Artifact #18451047112](https://github.com/ashrafhanfy1988-svg/virifixo/actions/runs/53262235219/artifacts/18451047112) was downloaded, extracted and independently hash-checked.
- [C2PA runtime run #49](https://github.com/ashrafhanfy1988-svg/virifixo/actions/runs/53262655977) passed four official fixtures (no manifest, valid signed JPEG, invalid-signature JPEG, signed MP4), five asynchronous report-isolation races, and a browser-level first-screen UI test for local image, SafeLink, QR decode-only, malware/intrusion statuses, and Arabic/English rendering.
- The unified report visibly separates image/video content, AI/deepfake, viruses/malware, link/QR/phishing, hacker/account/device intrusion, and source/publisher states. A decoded QR with no SafeLink result says its destination was not checked. SafeLink remains a limited local URL-text heuristic; it does not query destination reputation or scan page content.
- No antivirus engine, validated AI/deepfake detector, or device/account intrusion monitor is integrated. Reports must continue to state NOT SCANNED / NOT VERIFIED / NOT CHECKED rather than imply a clean result. C2PA validates local manifest integrity only; remote manifest, trust-list, revocation and OCSP lookups are disabled.
- Android 1.2.3 is still not accepted on the physical Galaxy A16. PDF Save as PDF, reopening the saved PDF, C2PA on-device checks, Arabic/English rendering and pagination remain outstanding. CI/browser tests do not certify those device behaviors.
- No merge to `main`, production deployment, YouTube API/Google Cloud setting change, external upload of user media, or external company communication occurred as part of this work.
