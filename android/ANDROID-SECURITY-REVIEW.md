# VIRIFIXO Android — Security and Privacy Review

**Review date:** 2026-12-15  
**Branch:** `android/google-play-prep`  
**Scope:** source-level review of `mobile/www/index.html`, `mobile/package.json`, `mobile/capacitor.config.json`, and `.github/workflows/android-debug.yml`.  
**Status:** preliminary source review only; not a penetration test, APK inspection, or Play security assessment.

## Executive summary

The current Android shell is a local-first Capacitor prototype. The checked-in app page validates YouTube URL format only and previews/inspects selected media locally. The reviewed page contains no `fetch()`, `XMLHttpRequest`, or `FormData` upload primitive; the Android CI workflow also asserts their absence. This is useful evidence about the current source, but it does not prove that the generated APK has no network traffic or that the native WebView and Android manifest are securely configured.

No authentication, account service, subscription, purchase, malware scanner, or cloud media-upload capability is implemented in this shell. Do not advertise those as available features.

## Findings

### 1. Secrets and YouTube API access

- The mobile package and Capacitor configuration reviewed contain no YouTube API key or production credential.
- The current YouTube screen validates URL syntax only; it explicitly tells the user that no YouTube API request was sent.
- Keep all YouTube API credentials on the server. Do not add them to JavaScript, app resources, build-time constants, or APK/AAB assets.
- Before enabling live verification, review the exact endpoint, request/response fields, consent, quota, retention, and YouTube policy implications separately.

**Current assessment:** no client-side API key observed in the reviewed files; live API integration is not implemented in this shell.

### 2. Local media privacy

- Image and video selection/preview are implemented in the bundled page.
- The source-level CI check rejects `fetch(`, `XMLHttpRequest`, and `new FormData(` in the app page and checks for local object-URL cleanup.
- JPEG EXIF inspection and video frame sampling are performed in browser APIs in the WebView.
- This is not equivalent to a runtime network-capture test. The final APK must be tested with network inspection while selecting and analyzing media, including on airplane mode.
- Avoid logging file names, EXIF values, GPS metadata, image contents, video frames, or content-URI values to remote telemetry.
- Review memory use and temporary canvas/object-URL cleanup with large and malformed files.

**Current assessment:** local-first design is present in source; runtime no-upload behavior remains to be independently verified on the built APK.

### 3. Capacitor and Android native configuration — not yet verified

The Android project is generated during CI using pinned Capacitor packages; native Gradle and manifest files are not checked into this branch. Therefore this source review cannot yet confirm:

- Android manifest permissions and exported activities/services/receivers;
- WebView debugging disabled in release builds;
- cleartext HTTP traffic disabled;
- navigation restricted to bundled app content and trusted HTTPS destinations;
- backup/data-extraction rules and whether sensitive app data is excluded;
- content-URI grants and file-picker behavior;
- release signing, key custody, and build provenance;
- dependency and plugin permissions after native project generation.

These are release blockers until the generated manifest, merged manifest, Gradle configuration, and APK contents are inspected.

### 4. Dependency and build integrity

- Capacitor packages are pinned to version 9.2.0 in `mobile/package.json`.
- CI installs packages and builds a debug APK; a successful build proves compilation, not runtime security.
- Add and commit a lockfile, then use `npm ci` in CI so transitive dependency resolution is reproducible.
- Generate a Software Bill of Materials (SBOM), review licenses, and run dependency/security checks before release.
- Pin third-party GitHub Actions to immutable commit SHAs where practical; review action major-version upgrades deliberately.

### 5. Authentication, billing, and entitlements

No login or payment feature is present. Before adding either:

- define a minimal account-data model and threat model;
- keep sessions/tokens in platform-backed secure storage;
- enforce plan entitlements and usage limits on the server, not in client flags;
- verify Google Play purchase tokens server-side;
- handle pending, refunded, revoked, expired, grace-period, and account-deletion states;
- add rate limits, abuse controls, audit-safe logging, and account deletion;
- never collect payment details directly in the app.

### 6. Malware and URL protection claims

SafeLink and QR Shield are separate prototypes and use heuristic URL indicators; they are not antivirus engines. The Android shell reviewed here does not include malware scanning. Any future file scanning must have a separate privacy and threat-model review, explicit user consent before file upload, a provider/engine evaluation, retention controls, and documented false-positive/false-negative limitations.

## Required release gates

| Gate | Evidence required | Status |
|---|---|---|
| Source-level local-media checks | CI syntax and assertions | Present in Android workflow; does not prove runtime behavior |
| APK native configuration | Generated/merged manifest and Gradle review | Not verified |
| No media upload | Network capture during image/video analysis | Not verified |
| No embedded secrets | APK/AAB content scan | Not verified |
| Reproducible dependencies | Committed lockfile and clean `npm ci` build | Not verified |
| Device compatibility | Physical-device matrix, large/corrupt media, offline tests | Partial user testing on one device; full evidence not recorded here |
| Release signing | Protected signing workflow and key-custody review | Not implemented/verified |
| Privacy disclosures | Compare actual data flows with policy and Play Data Safety | Not release-ready |
| Accounts and billing | Server-side entitlement and purchase-token tests | Not implemented |

## Next safe engineering actions

1. Add a committed lockfile and switch Android CI from `npm install` to `npm ci`.
2. Preserve a generated native Android project as a review artifact on the preparation branch, then inspect the merged manifest and release/debug WebView settings.
3. Add an automated APK scan for known secret patterns and inspect permissions/components.
4. Perform a device network-capture test proving local media bytes are not transmitted.
5. Keep all work on the Android preparation branch. No production deployment, Play Console submission, live billing, or paid service is authorized by this review.

**Conclusion:** the source shows a sensible local-first prototype and no observed client-side YouTube secret or media-upload primitive. It is not yet sufficient evidence to call the Android app security-reviewed or release-ready.
