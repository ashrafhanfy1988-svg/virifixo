# VIRIFIXO Android — isolated integration candidate

**Branch:** `fix/android-about-no-frames-2026-12-31`  
**Status:** CI build and automated tests passed for the 1.2.1 candidate; physical-device acceptance remains pending.  
**Production:** no merge, deployment, or YouTube API/server change is included in this branch.

## App identity

- App label: `VIRIFIXO`
- Existing package ID retained: `com.virifixo.mobile.safetytest`
- Android version code for the latest CI candidate: `4`
- Android version name: `1.2.1`
- Keep the existing installed app; do not install a second package.
- The CI workflow must sign with the existing VIRIFIXO upload certificate (alias `virifixo-upload`) and verify its full SHA-256 fingerprint before producing an updateable APK. If the required signing secrets are missing or do not match, the build must fail rather than produce an APK signed with a temporary key.

## Implemented in this candidate source

- A responsive Safety Center home screen with an always-visible report shortcut and direct cards for YouTube, local media, SafeLink/scam indicators, QR Shield, and guided account-security review.
- The account-security page is guidance only and clearly states that automatic account-compromise detection is not connected; it never asks for credentials.
- Report entry points no longer depend on finding a small off-screen grid item.

- YouTube video/channel metadata lookup through the existing Render endpoint `https://virifixo-1.onrender.com/api/verify`; the API key remains server-side.
- Local image/video preview and limited JPEG EXIF inspection; media bytes are not uploaded.
- Video files can be previewed locally; automatic frame extraction and frame thumbnails have been removed from this candidate and are not included in the report.
- SHA-256 fingerprinting for files up to 64 MB. Larger files receive an explicit “not calculated” status to avoid excessive on-device memory use.
- A unified evidence report with report ID, generation time, first-line outcome and next action, expandable evidence details, and explicit NOT TESTED / NOT PERFORMED disclosures.
- SafeLink local URL-structure review and QR Shield payload review; no destination is opened automatically.
- QR image decoding uses the browser BarcodeDetector when available and a bundled offline jsQR fallback otherwise; the QR image report also records a SHA-256 fingerprint.
- Android `ACTION_SEND` text-link reception for shared links, plus explicit Paste buttons. Shared links are only prefilled; no check or link opening occurs automatically.
- Native Android PDF export uses the Storage Access Framework to select a destination, renders the report WebView into A4 PDF pages, and reports success only after the PDF stream is written. Plain-text save and sharing remain separate actions.
- App label updated to VIRIFIXO while preserving the installed package ID.

## Honest capability limits

- YouTube checks retrieve public metadata; they do not establish authenticity, publisher identity, account security, or malware status.
- SafeLink and QR Shield are limited local heuristic checks, not antivirus and not reputation lookups.
- AI-generated media and forensic manipulation detection are NOT TESTED because no detector is integrated.
- SHA-256 identifies exact file bytes only; it does not prove authorship or authenticity.
- The Android share receiver accepts shared text links; it does not import or upload shared media files. Non-YouTube social links (including Reels) are reviewed as URL text only; the hosted video is not fetched or analyzed.
- Report export does not add malware scanning, AI detection, or authenticity verification; it only formats the existing evidence report as a PDF.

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

The latest verified GitHub Actions run (run `52909032680`, commit `0257bd60f840e07da1484aba22731a86fb176a3e`) completed successfully: 71 JavaScript tests passed, EXIF parser checks passed, Android build succeeded, package identity was `com.virifixo.mobile.safetytest` / version code `4` / version name `1.2.1`, APK size was 4,886,032 bytes, and the APK signer matched the configured persistent certificate. This is CI evidence only, not physical-device acceptance. A committed npm lockfile is still required before a reproducible release build; current top-level package versions are pinned, but transitive dependency resolution is not yet frozen.

**APK compact-build budget:** 8 MB.  
**Required device acceptance:** install as an update to the existing package only after CI confirms the exact upload-certificate fingerprint; then test incoming Share from YouTube/browser/social apps, paste, YouTube video and channel checks, offline/error handling, local image/video, SHA-256, SafeLink, QR image decoding, report export, Arabic/English layout, and no automatic link opening. See [DEVICE-ACCEPTANCE-CHECKLIST.md](DEVICE-ACCEPTANCE-CHECKLIST.md) for the detailed pass/fail steps.

No Play Store publication, production deployment, service-key change, or YouTube API quota/configuration change is authorized by this branch.
