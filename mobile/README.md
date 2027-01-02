# VIRIFIXO Android — isolated integration candidate

**Branch:** `integration/c2pa-android-1.2.3-2027-01-02`  
**Status:** CI candidate built successfully; physical-device acceptance on the Samsung Galaxy A16 is still pending.  
**Production:** no merge, deployment, or YouTube API/server change is included in this branch.

## App identity

- App label: `VIRIFIXO`
- Existing package ID retained: `com.virifixo.mobile.safetytest`
- Android version code for the update candidate: `6`
- Android version name: `1.2.3`
- Last CI-verified APK size (run #1237): `8,647,294` bytes (under the 9 MiB budget); this build includes the corrected local-video report wording.
- Last CI-verified APK SHA-256 (run #1237): `1c48b5e015d181c1ad645cc4c6b2ed472b19a58fc8c2caa06465deeab205a7dc`.
- Persistent signing certificate SHA-256: `01efc3a7426f361c7c1e880d26beb98e22e77f627e4e7c05b792c0834c5823d1`.
- Keep the existing installed app; do not install a second package.
- The CI workflow must sign with the existing VIRIFIXO upload certificate (alias `virifixo-upload`) and verify its full SHA-256 fingerprint before producing an updateable APK. If the required signing secrets are missing or do not match, the build must fail rather than produce an APK signed with a temporary key.

## Implemented in this candidate source

- A responsive Safety Center home screen with an always-visible report shortcut and direct cards for YouTube, local media, SafeLink/scam indicators, QR Shield, and guided account-security review.
- The account-security page is guidance only and clearly states that automatic account-compromise detection is not connected; it never asks for credentials.
- Report entry points no longer depend on finding a small off-screen grid item.

- YouTube video/channel metadata lookup through the existing Render endpoint `https://virifixo-1.onrender.com/api/verify`; the API key remains server-side.
- Local image/video preview and limited JPEG EXIF inspection; media bytes are not uploaded.
- Video-frame extraction, sampling, and thumbnails are removed from this candidate. The local media flow does not generate or display sampled video frames.
- SHA-256 fingerprinting for files up to 64 MB. Larger files receive an explicit “not calculated” status to avoid excessive on-device memory use.
- A unified evidence report with report ID, generation time, first-line outcome and next action, expandable evidence details, and explicit NOT TESTED / NOT PERFORMED disclosures.
- Report snapshots are kept in memory only and are cleared when the app page reloads or closes; YouTube response data is not written to localStorage or sessionStorage.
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

The GitHub Actions workflow runs JavaScript and API-boundary checks, report and QR regression tests, EXIF parser tests, native share-intent configuration tests, dependency audit, Android build, package/version/size checks, and upload-certificate verification. The latest CI-verified APK for this candidate was built in run #1237 from PR #154 head commit `891e61526a4ff26a2818d94798314d34297f4a97`, which includes the local-video wording correction (`c7eb14ea245f4ecd07daf4a416c1dcd163eb6aee`) and regression test (`874177ca99a710189cfa2d32c8701b9974878490`). It is version 1.2.3 / code 6; APK size was 8,647,294 bytes and SHA-256 was `1c48b5e015d181c1ad645cc4c6b2ed472b19a58fc8c2caa06465deeab205a7dc`. CI completed 102 Node tests and 9 C2PA tests with zero failures, passed EXIF checks, dependency audit, package/version/size checks and persistent signer verification. [Run #1237](https://github.com/ashrafhanfy1988-svg/virifixo/actions/runs/53255559234) · [APK artifact #18447788274](https://github.com/ashrafhanfy1988-svg/virifixo/actions/runs/53255559234/artifacts/18447788274). The artifact was downloaded and its APK hash independently matched the CI log. CI verified the APK signer against the existing VIRIFIXO upload certificate fingerprint `01efc3a7426f361c7c1e880d26beb98e22e77f627e4e7c05b792c0834c5823d1`. This candidate remains untested on the physical Galaxy A16. The CI run completed 102 Node tests and 9 dedicated C2PA tests with 0 failures in both suites, passed the JPEG EXIF parser tests, dependency audit at the configured high severity threshold, APK package/version/size checks, and persistent signing-certificate verification. This integration branch still uses `npm install` and does not yet contain `mobile/package-lock.json`. Companion draft PR #154 has committed lockfile v3 (128 package entries) and changed its workflow to `npm ci` only; runs #1241 and #1242 both passed on the current application source and reproduced the same APK hash. Until PR #154 is integrated into this branch, do not describe this branch itself as lockfile-based.

**APK compact-build budget:** 9 MiB, including the locally bundled C2PA WebAssembly engine.  
**Required device acceptance:** candidate `1.2.3` / code `6` has not yet been certified on the physical Galaxy A16. Install as an update to the existing package only after confirming the exact signing fingerprint; then test incoming Share from YouTube/browser/social apps, paste, YouTube video and channel checks, offline/error handling, local image/video, SHA-256, SafeLink, QR image decoding, report export, Arabic/English layout, and no automatic link opening. The earlier 1.2.0 device tests do not certify 1.2.3. See [DEVICE-ACCEPTANCE-CHECKLIST.md](DEVICE-ACCEPTANCE-CHECKLIST.md) for the detailed pass/fail steps.

No Play Store publication, production deployment, service-key change, or YouTube API quota/configuration change is authorized by this branch.
