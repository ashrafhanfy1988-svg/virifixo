# VIRIFIXO Android — isolated integration candidate

**Branch:** `fix/report-user-questions-2027-01-01`  
**Status:** CI candidate built successfully; physical-device acceptance on the Samsung Galaxy A16 is still pending.  
**Production:** no merge, deployment, or YouTube API/server change is included in this branch.

## App identity

- App label: `VIRIFIXO`
- Existing package ID retained: `com.virifixo.mobile.safetytest`
- Android version code for the update candidate: `6`
- Android version name: `1.2.3`
- Latest verified candidate APK size: `4,895,491` bytes (under the 8 MB budget).
- Latest candidate APK SHA-256: `6e0fc5c4d8f93f97c264cc04b4560631d9206556a71eae289ec99dae12465d30`.
- Persistent signing certificate SHA-256: `01efc3a7426f361c7c1e880d26beb98e22e77f627e4e7c05b792c0834c5823d1`.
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

The GitHub Actions workflow runs JavaScript and API-boundary checks, report and QR regression tests, EXIF parser tests, native share-intent configuration tests, dependency audit, Android build, package/version/size checks, and upload-certificate verification. The CI run completed 92 Node tests with 0 failures, passed the JPEG EXIF parser tests, dependency audit at the configured high severity threshold, APK package/version/size checks, and persistent signing-certificate verification. The workflow's `npm install` currently generates the dependency lockfile during CI rather than consuming a committed lockfile; a committed lockfile is still required before claiming fully reproducible dependency resolution.

**APK compact-build budget:** 8 MB.  
**Required device acceptance:** candidate `1.2.3` / code `6` has not yet been certified on the physical Galaxy A16. Install as an update to the existing package only after confirming the exact signing fingerprint; then test incoming Share from YouTube/browser/social apps, paste, YouTube video and channel checks, offline/error handling, local image/video, SHA-256, SafeLink, QR image decoding, report export, Arabic/English layout, and no automatic link opening. The earlier 1.2.0 device tests do not certify 1.2.3. See [DEVICE-ACCEPTANCE-CHECKLIST.md](DEVICE-ACCEPTANCE-CHECKLIST.md) for the detailed pass/fail steps.

No Play Store publication, production deployment, service-key change, or YouTube API quota/configuration change is authorized by this branch.


## C2PA provenance checks (candidate build)

The Android candidate can inspect embedded C2PA Content Credentials in local JPEG and PNG files with the official `@contentauth/c2pa-web` 0.17.5 SDK. The selected image bytes are processed in the device browser/WebView and are not uploaded. The pinned SDK WebAssembly runtime is downloaded from jsDelivr when a supported image is analyzed; this is a runtime dependency download, not a media upload. Remote-manifest fetching and trust lookups are disabled in this candidate, so `Valid` means the SDK found no validation errors but does not establish that the signer is trusted. Only an explicit `Trusted` result is labeled trusted. A missing manifest or missing AI-origin declaration is not evidence that an image is original or human-created. If a C2PA action explicitly declares `trainedAlgorithmicMedia`, VIRIFIXO reports that declaration as provenance evidence, not as an independent AI detector. Video/audio C2PA parsing, dedicated face-deepfake detection, and AI-audio detection are not included in this candidate. The separate Detectra section below documents its limited eight-frame video screening signal.


## Detectra AI image screening (candidate build)

The image-analysis flow can optionally run the MIT-licensed Detectra v3 ONNX model from `TensorFold/detectra-v1` (pinned revision `d8709d3c39aa69ab862748badce0d4a06e90bf4c`). The model is approximately 43.7 MB and is downloaded only after the user confirms the first-time download. Its SHA-256 is verified against `1414b9aafaa01a644ed706224973f09b53a1388282104409862df9893b1b962b` before inference. ONNX Runtime Web executes the model locally using WASM; the selected image is not uploaded. The preprocessing follows the model card's 384px center-crop and ImageNet normalization. Scores at or above 0.65 are labeled an AI-likely model signal, scores at or below 0.35 are labeled no strong AI signal, and the middle band is inconclusive. These are screening bands only: a high score is not proof of AI generation, and a low score is not proof of human origin or authenticity. For video files, the same image model may screen eight evenly sampled frames as an exploratory frame-level signal. This is not a dedicated face-swap/deepfake video detector; its image thresholds are not validated for video, it does not analyze audio, and it does not detect every form of manipulation. Model source: https://huggingface.co/TensorFold/detectra-v1.
