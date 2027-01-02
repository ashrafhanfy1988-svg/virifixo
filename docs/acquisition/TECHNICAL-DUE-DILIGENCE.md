# VIRIFIXO — Technical Due-Diligence Overview

**Snapshot:** 16 December 2026  
**Status:** Internal acquisition preparation. This is a factual description of the current product and isolated development work, not a claim of buyer interest or external endorsement.

## 1. Product summary

VIRIFIXO is an independent media-verification utility. Its current working flow retrieves public YouTube video/channel metadata through YouTube Data API v3 and provides local browser-based inspection of selected image/video files. The product presents observations and supporting indicators; it does not make a definitive truth, authenticity, or manipulation determination.

The public presentation is bilingual (Arabic and English). The GitHub Pages presentation is labelled **VIRIFIXO 6.0** while the current public demo engine and Render API are labelled **5.5**. These are different layers and should not be conflated.

## 2. What a reviewer can test today

### Public web application

Entry point: https://ashrafhanfy1988-svg.github.io/virifixo/public/

- Submit one public YouTube video URL or channel URL for metadata lookup.
- Video results can include video ID, title, channel title and ID, thumbnail, description, public view/like/comment counts when returned, duration, publication date, and source attribution.
- Channel results can include channel ID/title, description, thumbnail, public subscriber count when visible, video count, total views, and channel creation date.
- The page explains that public metadata does not prove the authenticity of a video or channel.
- Image files are inspected in the browser. EXIF fields are displayed when present and readable.
- Video files can be previewed locally and sampled at five points across the duration.
- Static source inspection of the current public frontend shows local object-URL, EXIF, video-element, and canvas handling, with no selected-file upload call to the VIRIFIXO API. This is not yet a live browser Network-panel verification; third-party CDN and hosting requests remain separate.

### Backend API

- Host: Render service `virifixo-1.onrender.com`.
- Runtime: Node.js (repository requires Node >=20).
- Framework: Express 4.21.2.
- Current public backend version: 5.5.
- `GET /health` reports whether the server-side YouTube API key is configured.
- `POST /api/verify` accepts a JSON body with `type` (`video` or `channel`) and a public YouTube URL.
- The backend uses YouTube Data API v3; the current source does not scrape YouTube pages.
- The YouTube API key is held server-side in the Render environment and is not embedded in the browser or Android package.

### Android preview

The Android work is kept on separate draft branches and is not a public Play Store release.

- The connected API Preview uses the same server-side `/api/verify` workflow.
- The owner reported successful YouTube metadata retrieval and separate YouTube playback on a Samsung Galaxy A16 on 14–15 December 2026.
- The owner also reported that three installed VIRIFIXO app variants opened and worked. The exact installed APK hash was not captured at the time, so this result must remain labelled owner-reported and must not be attributed to a particular CI artifact.
- The Android preview contains local image/EXIF and five-frame video sampling workflows.
- A separate draft Android branch adds local SafeLink URL-text indicators and QR Shield text/image handling. This branch is not part of the public website or production API. Physical-device tests for SafeLink and QR image decoding remain outstanding.

## 3. Architecture and data flow

```text
Browser / Android WebView
        |
        | HTTPS JSON request: type + public YouTube URL
        v
Render Node.js / Express API
        |
        | server-side API key
        v
YouTube Data API v3
        |
        v
Structured public metadata returned to the client

Selected image/video files
        |
        v
Local browser/WebView processing
(EXIF reading, preview, five-frame sampling)
        |
        v
No media-file upload in the current frontend flow
```

The public frontend is hosted on GitHub Pages. The API is hosted separately on Render. The current public application does not provide user accounts, an organization database, persistent case storage, subscriptions, or payment processing.

## 4. Security and privacy controls currently visible in source

- The YouTube API key is server-side; no key is bundled in the frontend or Android app.
- CORS is restricted to the GitHub Pages origin and the HTTPS Capacitor WebView origin `https://localhost`.
- Express JSON parsing is limited to 10 KB.
- The API sets security-related response headers including `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy`, and `Cache-Control: no-store`.
- The frontend does not send selected local image/video bytes to the verification endpoint.
- The published policy under public/privacy-policy.html describes YouTube response data being processed in memory, cleared on page reload/close, and removed from display no later than 30 days if a report remains open; it says there is no persistent database/localStorage/sessionStorage storage or complete YouTube-results download/export. It also identifies the project contact email and third-party infrastructure logs. Older 14 November policy drafts in the Library are historical and must not be used as the current policy.

**Important distinction:** the current public `main` backend still constructs the Google API request with the key in the server-to-server query string. An isolated draft hardening PR proposes moving it to the `X-Goog-Api-Key` header, rejecting redirects, and normalizing upstream errors. That proposal has passed its isolated automated test suite but has not been merged or deployed.

**Open security work:**
- Per-client rate limiting has not been enabled. The Render ingress/client-address trust chain and instance topology must be verified before implementing it safely.
- No independent penetration test or external security certification is claimed.
- The published public/terms-of-service.html still calls itself a general template and requests legal review; it is not represented as counsel-reviewed.
- No malware scanning or antivirus engine is present in the current product.
- No enterprise SSO, tenant isolation, immutable audit store, or encrypted evidence vault is present.

## 5. Security-preview features: SafeLink and QR Shield

These are isolated Android preview features, not current production security services.

### SafeLink

- Examines URL text locally for indicators such as insecure HTTP, known shortening services, punycode labels, suspicious wording, IP-literal hosts, and redirect-style parameters.
- Does not resolve DNS, open the URL, follow redirects, fetch page content, query a reputation provider, or send the submitted URL to a server.
- A low indicator score does not prove safety; a high score does not prove fraud.

### QR Shield

- Reviews pasted QR text locally.
- Can identify web URLs, non-web action schemes, contact cards, Wi-Fi configuration payloads, and selected suspicious URL patterns.
- QR image decoding depends on the Android WebView's Barcode Detection support. If unavailable, the app must report that limitation and allow pasted QR text as an alternative.
- Does not automatically open decoded links or upload QR image/payload data.
- QR Shield and SafeLink are heuristic review aids, not antivirus or malware detection.

The latest draft branch (PR #57, head `b546b125cac7a0fafcf4c35e89786359d38631ee`) adds expanded private/special-purpose address tests, QR secret-redaction tests, successful QR image decoding coverage, bounded/deduplicated payload handling, and bitmap cleanup checks. GitHub Actions run #146 passed on 16 December 2026: 18/18 Android Node tests passed, EXIF parser tests passed, and the debug APK built and uploaded. This is CI evidence only. The artifact used a temporary runner signing key because all four persistent signing secrets were empty; it is not established as update-compatible with the installed app. Physical Galaxy A16 acceptance remains pending.

## 6. Explicit non-claims

The current product does **not** claim to provide:
- definitive deepfake or AI-manipulation detection;
- proof that a video/image is authentic or false;
- discovery of the first/original publication across the internet;
- universal reverse-image or source tracing;
- antivirus, malware scanning, or guaranteed phishing detection;
- legal chain of custody or court-admissible evidence by default;
- persistent case management, enterprise multi-tenancy, SSO, or immutable audit storage;
- subscriptions, billing, Google Play publication, or a production Android release;
- official YouTube/Google integration, endorsement, or partnership.

The Evidence Vault, advanced forensic detectors, reputation/threat-intelligence integrations, and enterprise workflow APIs are proposed roadmap items only.

## 7. Known technical gaps and due-diligence questions

1. **API hardening:** review and accept the isolated backend hardening PR; do not deploy it during the YouTube review without separate approval.
2. **Abuse controls:** verify Render proxy headers, client identity, and instance topology before selecting a rate-limiting design.
3. **Dependency security:** run a fresh dependency audit and review third-party licenses before buyer handoff.
4. **Operational reliability:** repeat health and real API checks, record cold-start latency, upstream quota behavior, and error rates.
5. **Android signing:** the owner has a verified local PKCS12 keystore with alias `virifixo-debug`; do not create a replacement key. The latest CI artifact used the runner's temporary debug key because the four repository signing secrets were empty. Earlier comparison found none of the five inspected APKs matched the owner's local keystore fingerprint. Configure repository secrets only through GitHub Settings if enabling persistent CI signing, then compare exact package ID and signing-certificate SHA-256 before any installation. Do not uninstall or overwrite working apps on a mismatch. No release-signed Play Store artifact exists.
6. **Device acceptance:** repeat YouTube video/channel, playback, Arabic/English, offline, media, SafeLink, and QR tests on the exact APK hash selected for evaluation.
7. **IP and legal review:** verify authorship, assignment, third-party library licenses, branding rights, and any transfer restrictions before a sale agreement.

## 8. Acquisition proposition

The preferred transaction objective is a full acquisition/transfer of the VIRIFIXO project and transferable intellectual property. A strategic partnership or product integration may be considered if proposed by a prospective buyer. This is not an investment round and no buyer interest is implied.

Potential evaluation audiences include Google/YouTube, OpenAI, Microsoft, Meta, Adobe, and relevant media, cybersecurity, and intelligence technology organizations. No new outreach or offer is authorized by this document.

A buyer should evaluate the working public demo and source code first, then inspect the isolated preview branches and test evidence. Proposed roadmap features must remain clearly separated from delivered functionality.

## 9. Additional due-diligence blockers discovered during repository reconciliation

- **Canonical demo URL:** the buyer demo is https://ashrafhanfy1988-svg.github.io/virifixo/public/ (presentation 6.0 / demo engine 5.5). The root README.md still links to https://ashrafhanfy1988-svg.github.io/virifixo/, whose root index.html is an older 5.5 page. Use the explicit /public/ URL for evaluation and reconcile the README later under a separately approved change.
- **YouTube host validation mismatch:** the public frontend accepts youtube-nocookie.com, while the current main/server.js rejects it. The isolated backend PR adds support only for a valid /embed/{11-character-video-id} video URL and rejects it for channel checks; the new tests and CI are pending. Do not claim this is fixed in production.
- **Dependency reproducibility:** no package-lock.json is present on current main. The isolated backend PR now adds a lockfile, switches CI to npm ci, and runs a production dependency audit; its latest four-runtime CI passed, but these changes are not merged or deployed.
- **Canonical legal pages:** the current public demo links to public/privacy-policy.html and public/terms-of-service.html. Older root-level legal files and historical Library drafts are not the canonical public pages. The published Terms still contains a general-template/legal-review disclaimer.
- **Network proof:** source inspection supports local file handling, but a browser Network-panel capture on the deployed /public/ site is still required before making a definitive external statement that no media bytes leave the device.
- **YouTube review:** the owner reports that YouTube acknowledged the compliance clarification on 10 December 2026 and the review remained pending as of this snapshot. An acknowledgement is not an approval.
- **Ownership and data room:** no signed contributor/IP assignment register or complete controlled buyer data room has been verified. The Markdown pack in this branch is a working index and demonstration guide, not a complete legal or technical data room.

## 10. Verification updates — 16 December 2026

- **Backend redirect behavior:** PR #59 adds a local HTTP 302 integration regression test in commit `1b23cd1ef707a66716bf424c606b48fff21dd17e`. It uses Node's native fetch and asserts that the redirect target is not followed, the API returns a controlled 502, and test credentials / redirect details are not exposed. Both push run #23 (`49761059572`) and pull-request run #24 (`49761070997`) passed across Node.js 20, 22, 24, and 26. The redirect regression passed in all four jobs; Node 24/26 report 27 tests passed and 0 failed, and Node 20/22 test steps also passed. Production dependency audit reported 0 vulnerabilities in each job. This remains isolated CI evidence; PR #59 is draft and not deployed.
- **Android local keystore:** the owner already created and verified the local PKCS12 signing keystore, alias `virifixo-debug`. Its private certificate fingerprint is retained in the owner's local records; it is not reproduced here. Four GitHub Actions signing secrets are still unconfigured. Earlier APK comparisons found no match to this keystore, so update compatibility is not established.
- **Android SafeLink/QR:** PR #57 run #146 passed 18/18 Node tests and built/uploaded a debug APK, but used an ephemeral runner key. This is automated CI evidence, not physical Galaxy A16 acceptance or an installable update guarantee.


## 11. Backend regression CI result — 16 December 2026

The exact PR #59 head commit `1b23cd1ef707a66716bf424c606b48fff21dd17e` has now passed two independent GitHub Actions triggers:

- Push run #23: https://github.com/ashrafhanfy1988-svg/virifixo/actions/runs/49761059572
- Pull-request run #24: https://github.com/ashrafhanfy1988-svg/virifixo/actions/runs/49761070997

All four Node.js matrix jobs (20, 22, 24, 26) completed successfully, including `npm ci`, production dependency audit, syntax validation, and automated test execution. The new real HTTP 302 redirect-rejection test passed in all four jobs. Node 24 and 26 logs explicitly report 27 tests passed and 0 failed; Node 20 and 22 logs also show the redirect test passed and the test step completed successfully. The production dependency audit reported zero vulnerabilities in each job.

This result verifies the isolated branch only. It does not establish live YouTube API behavior, Render deployment health, penetration-test certification, or production acceptance. No merge or deployment was performed.


## 12. Android CI follow-up — 16 December 2026

PR #57 validation run #147 completed successfully: https://github.com/ashrafhanfy1988-svg/virifixo/actions/runs/49761388558

- 18 Android Node tests passed.
- 15 base API integration assertions passed, including stale-response cancellation, request privacy, player reset, and media workflow checks.
- EXIF parser tests passed.
- Native Android project generation, Gradle debug APK build, and artifact upload succeeded.
- Artifact `virifixo-android-debug`, ID `16980123487`, ZIP SHA-256 `86c587115e56b79186c0aa6c734b009179ff2530b52f333b064bd5b45d2265c6`, size 4,401,458 bytes.
- Persistent signing secrets remained empty; the build used a temporary runner debug key and is not approved as an update for existing installations.
- No physical Galaxy A16 test is established. Non-blocking SDK Manager, Gradle, and GitHub artifact-action runtime deprecation warnings remain.

This is CI build/test evidence only. PR #57 remains draft, unmerged, and undeployed.

## 13. Current-state addendum — 2 January 2027

Sections above are a historical snapshot from 16 December 2026. The following is the current verified Android report candidate state and supersedes the older PR #57 / #59 Android references where they conflict:

- Consolidated Android candidate: draft PR #154, Android 1.2.3 / versionCode 6, package `com.virifixo.mobile.safetytest`. Latest source-changing build [run #1280](https://github.com/ashrafhanfy1988-svg/virifixo/actions/runs/53262235219) passed 107 Node tests and 12 C2PA tests with zero failures, EXIF checks, dependency audit, package/version/size validation, and persistent signer verification.
- APK size 8,648,262 bytes; APK SHA-256 `87faf96f7e47a10baf3e3746e743aedaf498a33c460442a9b8bfc52529a15075`; signer certificate SHA-256 `01efc3a7426f361c7c1e880d26beb98e22e77f627e4e7c05b792c0834c5823d1`. The [artifact #18451047112](https://github.com/ashrafhanfy1988-svg/virifixo/actions/runs/53262235219/artifacts/18451047112) was downloaded, extracted, and hash-checked.
- The Android unified first-screen report shows explicit states for image/video content, AI/deepfake, viruses/malware, link/QR/phishing, hacker/account/device intrusion, and source/publisher. QR decode-only is distinct from destination review. A real browser test in [C2PA runtime run #49](https://github.com/ashrafhanfy1988-svg/virifixo/actions/runs/53262655977) verified local image, SafeLink, QR decode-only, malware/intrusion statuses, and Arabic/English display.
- SafeLink is a local URL-text heuristic. It does not resolve DNS, follow redirects, fetch page contents, query external reputation, or scan malware. QR decoding does not prove the destination is safe. YouTube metadata does not scan video content.
- No antivirus engine, validated AI/deepfake forensic detector, or device/account intrusion monitor is integrated. Those results must remain NOT SCANNED / NOT VERIFIED / NOT CHECKED. C2PA validates local provenance-manifest integrity only; remote manifest fetching, trust-list, revocation and OCSP lookups are disabled. A valid manifest does not prove scene truth or absence of AI.
- Video frame extraction/sampling has been removed from the current Android media flow. Local media review is limited to supported metadata and preview; it does not analyze image/video/audio content for authenticity or manipulation.
- No physical Galaxy A16 acceptance of Android 1.2.3 is claimed. C2PA on-device behavior, PDF Save as PDF, reopening the saved file, Arabic/English rendering and pagination remain open. CI/browser success does not certify the native print UI.
- PR #154 remains draft and unmerged. No main-branch merge, production deployment, YouTube API/Google Cloud configuration change, external upload of user media, or external company communication is authorized by this candidate work.
