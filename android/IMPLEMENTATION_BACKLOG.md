# VIRIFIXO Android — Implementation Backlog and Verification Gates

**Status:** Internal engineering backlog; not evidence of implementation.  
**Branch:** `android/google-play-prep`  
**Baseline:** 2026-12-13  
**Release authorization:** Not granted.

## Ground rules

- Keep all work on this Android branch until reviewed.
- Do not merge, deploy, publish, create live billing products, or incur paid costs.
- Do not change the existing public website, Render production API, Google Cloud project, API key, quota, or YouTube review configuration.
- Keep local media on-device. No upload path is in scope for the first release.
- The YouTube API key must remain server-side.
- Treat verification results as indicators with explicit coverage and limitations, not authenticity verdicts.

## Phase 0 — Baseline and build reproducibility

- [ ] Record current public web and API contracts without changing them.
- [ ] Confirm supported minimum Android version and target SDK from current Play requirements before selecting toolchain versions.
- [ ] Select and pin Capacitor/native plugin versions only after compatibility review.
- [ ] Add a reproducible local Android build procedure and CI build validation.
- [ ] Document required Java, Android SDK, Gradle, Node, and package manager versions.
- [ ] Confirm no secrets or production credentials are required to build the app.
- [ ] Produce a debug build artifact for internal testing only; do not publish it.

**Gate:** A clean checkout can build the Android debug app reproducibly without production credentials or paid services.

## Phase 1 — Real app shell and navigation

- [ ] Bundle app HTML/CSS/JS and assets locally; no remote website dependency.
- [ ] Add native Android application shell and app identity.
- [ ] Implement Home, YouTube Check, Local Media, Reports, Settings, Privacy, Terms, and Support navigation.
- [ ] Implement English/Arabic switching and verify RTL on device.
- [ ] Add system back navigation, app lifecycle handling, loading/error states, and offline messaging.
- [ ] Add accessibility labels, TalkBack support, scalable text, and adequate contrast.

**Tests:** cold launch, restart, rotation/resizing where supported, back navigation, language switch, RTL layout, TalkBack navigation, airplane mode.

## Phase 2 — Local image analysis

- [ ] Use Android document picker and content URIs.
- [ ] Display file name, MIME type, and size before analysis.
- [ ] Preview images without copying them to public storage.
- [ ] Inspect available EXIF fields and clearly show when metadata is absent.
- [ ] Handle EXIF orientation and malformed metadata safely.
- [ ] Release temporary resources when the user exits the workflow.
- [ ] Keep all image bytes on-device.

**Tests:** JPEG, PNG, HEIC where supported, rotated images, missing EXIF, malformed metadata, large files, revoked URI permission, airplane mode, network inspection confirming no media upload.

## Phase 3 — Local video analysis

- [ ] Use Android document picker and content URIs.
- [ ] Preview supported video formats locally.
- [ ] Extract five representative frames using a memory-conscious approach.
- [ ] Show frame timestamps and explain sampling limitations.
- [ ] Handle unsupported codecs, corrupt files, long videos, and low-memory devices without crashing.
- [ ] Do not upload video or extracted frames.

**Tests:** common MP4 codecs, variable frame rate where available, long/high-resolution clips, corrupt media, unsupported codec, memory pressure, airplane mode, network inspection confirming no video/frame upload.

## Phase 4 — YouTube URL verification

- [ ] Validate supported YouTube video/channel URL formats in the app.
- [ ] Call only the existing approved HTTPS API contract after a separate review of the exact request/response behavior.
- [ ] Keep API credentials on the server.
- [ ] Handle Render cold starts, timeouts, unavailable service, quota exhaustion, invalid input, and server errors.
- [ ] Display only fields permitted by the applicable YouTube policies and the existing review scope.
- [ ] Implement the applicable retention/display rules and do not add YouTube result downloads or raw-data export.

**Tests:** valid video URL, valid channel URL, malformed URL, unsupported host, timeout, offline, API error, quota response, key absence from APK/AAB and app resources.

**Gate:** No new YouTube API fields, scopes, storage, exports, or production API changes without explicit policy and owner review.

## Phase 5 — Reports and local history

- [ ] Separate YouTube metadata-check reports from local-media analysis reports.
- [ ] Show timestamp, source, checks performed, evidence coverage, and limitations.
- [ ] Save local-media reports on-device only after explicit user action.
- [ ] Apply YouTube-specific retention and display restrictions to YouTube results.
- [ ] Keep local-media export separate from YouTube report export.
- [ ] Add clear delete-local-report controls.

**Tests:** report accuracy against API response, local report persistence, delete behavior, retention behavior, export review, app restart.

## Phase 6 — Accounts, usage, and subscriptions (blocked pending approval)

- [ ] Define minimal account data and authentication threat model.
- [ ] Design registration, email verification, login, recovery, logout, and account deletion.
- [ ] Implement server-side entitlements and an atomic usage ledger.
- [ ] Define failed-request charging and idempotency rules.
- [ ] Design Google Play purchase-token verification on the server.
- [ ] Handle pending, active, grace, hold, cancelled, expired, refunded, and revoked states.
- [ ] Implement restore/manage subscription flows.
- [ ] Implement account deletion and documented billing-record retention.
- [ ] Calculate hosting, API quota, support, tax, refund, and Play fee exposure.
- [ ] Obtain explicit approval for prices, quotas, production backend work, and spending.

**Blocked:** No live products, real payment collection, account production service, or paid entitlement activation until the security/privacy/cost review and owner approval are complete.

## Phase 7 — Security, privacy, and release readiness

- [ ] Review dependencies, licenses, and software bill of materials.
- [ ] Test authentication/session handling if accounts are approved.
- [ ] Verify no API keys, signing keys, service-account credentials, or private tokens are packaged.
- [ ] Verify network traffic and local-first media handling.
- [ ] Review privacy policy, terms, Data Safety declarations, support details, and deletion disclosures against observed behavior.
- [ ] Complete regression, accessibility, performance, and physical-device test matrix.
- [ ] Prepare monitoring, incident response, backup, and support procedures.
- [ ] Prepare store listing and screenshots only after actual app behavior is verified.
- [ ] Obtain explicit owner go/no-go approval before any Play Console production submission.

## Evidence register

For every completed checklist item, attach:
- commit SHA and code location;
- exact test command or device/model/Android version;
- test input category (without exposing personal media);
- expected and observed result;
- pass/fail and any known limitation;
- relevant CI run or sanitized test log.

A checked item without evidence is not considered verified.

## Immediate next engineering task

Start with Phase 0: confirm toolchain compatibility and create a locally reproducible Android debug build plan. Do not add paid dependencies or modify production services. The existing HTML prototype remains a UX reference only until it is bundled into a real native Android application.
