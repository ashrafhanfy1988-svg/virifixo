# VIRIFIXO Android — isolated integration candidate

**Branch:** `feature/document-verification-foundation-2026-12-26`  
**Status:** source integration in progress; CI build and physical-device acceptance are still required.  
**Production:** no merge, deployment, or YouTube API/server change is included in this branch.


## Official document & immigration photo review

The current candidate includes an initial local-only document photo review screen backed by the shared `shared/document-verification` engine. It measures decoded image dimensions, reviews a small set of EXIF observations, calculates SHA-256 within the configured size limit, and offers an optional source-backed profile for the Saudi tourist eVisa photo. That profile checks exact 200×200 pixel dimensions and the 5–100 KB file-size range against the official Saudi eVisa photo page. Face coverage, white/plain background, shadows, pose, single-person framing and the six-month recency requirement are disclosed for human review only; no automated face or image-content assessment is claimed. Other Saudi document types remain **NOT VERIFIED** until their own official profiles are sourced.

The shared engine is copied into `mobile/www/shared/document-verification` by `scripts/copy-shared-document-engine.mjs` before Capacitor sync. Do not bypass this copy step when preparing Android assets.

This is not passport or identity-document authentication, face matching, liveness, a forgery detector, malware scanning, or official immigration approval. Document images and exact GPS coordinates are not uploaded or included in report evidence. Profile source: https://visa.visitsaudi.com/Home/PhotoSpecifications (checked 2026-12-26; this is the review date, not a claim about the authority's publication date). Physical-device acceptance on the Samsung Galaxy A16 remains required; CI success alone does not complete release testing.

## App identity

- App label: `VIRIFIXO`
- Existing package ID retained: `com.virifixo.mobile.safetytest`
- Android version code for the update candidate: `3`
- Android version name: `1.2.0`
- Keep the existing installed app; do not install a second package.
- The CI workflow must sign with the existing VIRIFIXO upload certificate (alias `virifixo-upload`) and verify its full SHA-256 fingerprint before producing an updateable APK. If the required signing secrets are missing or do not match, the build must fail rather than produce an APK signed with a temporary key.

## Implemented in this candidate source

- A responsive Safety Center home screen with an always-visible report shortcut and direct cards for YouTube, local media, SafeLink/scam indicators, QR Shield, and guided account-security review.
- The account-security page is guidance only and clearly states that automatic account-compromise detection is not connected; it never asks for credentials.
- Report entry points no longer depend on finding a small off-screen grid item.

- YouTube video/channel metadata lookup through the existing Render endpoint `https://virifixo-1.onrender.com/api/verify`; the API key remains server-side.
- Local image/video preview and limited JPEG EXIF inspection; media bytes are not uploaded.
- Five video-frame samples remain available in the local preview screen. Frame thumbnails and verbose file metadata are not included in the evidence report.
- SHA-256 fingerprinting for files up to 64 MB. Larger files receive an explicit “not calculated” status to avoid excessive on-device memory use.
- A unified evidence report with report ID, generation time, first-line outcome and next action, expandable evidence details, and explicit NOT TESTED / NOT PERFORMED disclosures.
- SafeLink local URL-structure review and QR Shield payload review; no destination is opened automatically.
- QR image decoding uses the browser BarcodeDetector when available and a bundled offline jsQR fallback otherwise; the QR image report also records a SHA-256 fingerprint.
- Android `ACTION_SEND` text-link reception for shared links, plus explicit Paste buttons. Shared links are only prefilled; no check or link opening occurs automatically.
- App label updated to VIRIFIXO while preserving the installed package ID.

## Honest capability limits

- YouTube checks retrieve public metadata; they do not establish authenticity, publisher identity, account security, or malware status.
- SafeLink and QR Shield are limited local heuristic checks, not antivirus and not reputation lookups.
- AI-generated media and forensic manipulation detection are NOT TESTED because no detector is integrated.
- SHA-256 identifies exact file bytes only; it does not prove authorship or authenticity.
- The Android share receiver accepts shared text links; it does not import or upload shared media files. Non-YouTube social links (including Reels) are reviewed as URL text only; the hosted video is not fetched or analyzed.
- Report actions currently copy, share, or save a plain-text evidence report; native PDF export is not implemented in this candidate.

## Build and validation

From this directory:

```bash
npm install --no-audit --no-fund
npx cap add android
node scripts/configure-android-native.mjs
npx cap sync android
cd android
./gradlew assembleDebug
```

The GitHub Actions workflow runs JavaScript and API-boundary checks, report and QR regression tests, EXIF parser tests, native share-intent configuration tests, dependency audit, Android build, package/version/size checks, and upload-certificate verification. A committed npm lockfile is still required before a reproducible release build; current top-level package versions are pinned, but transitive dependency resolution is not yet frozen.

**APK compact-build budget:** 8 MB.  
**Required device acceptance:** install as an update to the existing package only after CI confirms the exact upload-certificate fingerprint; then test incoming Share from YouTube/browser/social apps, paste, YouTube video and channel checks, offline/error handling, local image/video, SHA-256, SafeLink, QR image decoding, report export, Arabic/English layout, and no automatic link opening. See [DEVICE-ACCEPTANCE-CHECKLIST.md](DEVICE-ACCEPTANCE-CHECKLIST.md) for the detailed pass/fail steps.

No Play Store publication, production deployment, service-key change, or YouTube API quota/configuration change is authorized by this branch.
