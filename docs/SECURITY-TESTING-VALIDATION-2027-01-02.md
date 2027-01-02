# VIRIFIXO Security Testing & Validation Report — Candidate 6.0 / Android 1.2.3

**Validation date:** 2 January 2027  
**Engineering branch:** `feat/youtube-description-link-evidence-2027-01-02`  
**Pull request:** [#155 — Draft](https://github.com/ashrafhanfy1988-svg/virifixo/pull/155)  
**Website evaluation preview:** https://virifixo-evidence-preview-20270102.onrender.com

## 1. Automated CI result

**PASS — GitHub Actions run 53287731125**

Run: https://github.com/ashrafhanfy1988-svg/virifixo/actions/runs/53287731125

The complete `build-debug-apk` job completed successfully, including:
- JavaScript syntax validation.
- Backend and Android API integration validation.
- 118 Node regression tests (118 passed, 0 failed).
- Separate JPEG EXIF sub-IFD parser test.
- Detectra preprocessing, model pinning, checksum and score-band tests.
- C2PA manifest interpretation and report wiring tests.
- Local video-frame sampling, score aggregation and thumbnail-free report tests.
- Website and Android Detectra wiring tests.
- Mobile dependency audit.
- Android native project generation and debug APK build.
- APK package identity, checksum and persistent signer verification.
- Internal APK artifact upload.

## 2. Detectra model validation

- Model: `TensorFold/detectra-v1`, pinned revision `d8709d3c39aa69ab862748badce0d4a06e90bf4c`.
- Expected SHA-256: `1414b9aafaa01a644ed706224973f09b53a1388282104409862df9893b1b962b`.
- CI downloaded the model, verified the exact SHA-256, created an ONNX Runtime Web/WASM session and executed inference on a dummy tensor.
- Smoke result: PASS; input `pixel_values`; output `logit`; dummy-tensor probability `0.0058924371`.

**Interpretation:** this confirms the pinned model loads and executes through the selected runtime. The dummy-tensor probability is not a media classification result. Classification accuracy, calibration and false-positive/false-negative rates have not been independently validated on a rights-cleared real-world image/video test set.

## 3. Android candidate package

- Package: `com.virifixo.mobile.safetytest`.
- Version: `1.2.3`.
- Version code: `6`.
- APK size: `4,926,701` bytes.
- APK SHA-256: `896bca16d6764fe6e4c6d7ae4c22d3f7702bb7a91daff9b7511c33b158eba984`.
- Signing certificate SHA-256: `01efc3a7426f361c7c1e880d26beb98e22e77f627e4e7c05b792c0834c5823d1`.
- CI verified that the built APK signer matches the configured persistent debug signing certificate.
- Internal artifact: [Download virifixo-android-debug](https://github.com/ashrafhanfy1988-svg/virifixo/actions/runs/53287731125).

This is an internal debug APK, not a Play Store release package. The APK has not yet been manually accepted on the Samsung Galaxy A16 after these candidate changes.

## 4. Website candidate

- Isolated Render preview: https://virifixo-evidence-preview-20270102.onrender.com
- The candidate is served from the isolated engineering branch, not the production deployment.
- Static asset/deployment checks are available through Render. Interactive browser acceptance with real images and videos, first-use model download, inference and print/PDF remains outstanding.
- The website report uses local C2PA parsing and optional Detectra screening. The media bytes remain local; public model/runtime assets may be downloaded after user consent.
- The YouTube result panel shows concise source evidence and local description-link indicators. The URLs are not fetched, followed, DNS-resolved or reputation-checked.

## 5. Implemented scope and limits

- C2PA: embedded JPEG/PNG manifest parsing via `@contentauth/c2pa-web` 0.17.5. Remote manifests and trust lookups are disabled; valid manifest integrity does not prove signer identity.
- Image AI: Detectra v3 screening signal; not proof of AI generation, human origin or authenticity.
- Video AI: the same image classifier screens up to eight sampled frames. Thresholds are not calibrated for video; this is not a dedicated deepfake detector and audio is not analyzed. No frame thumbnails are included.
- SafeLink/QR: local URL-text and QR payload indicators only.
- YouTube: public metadata via server-side Data API v3; not a media safety scan.
- Privacy: selected image/video bytes are not uploaded for C2PA or Detectra processing.

## 6. What this report does not certify

The successful CI run does not certify:
- Antivirus or malware detection; no full AV engine is integrated.
- URL reputation, DNS, redirects, destination-page scanning or malware hash reputation.
- Dedicated face-swap/deepfake video detection.
- AI-audio or voice-cloning detection; audio is not analyzed.
- Device/account compromise detection.
- Detectra accuracy on real media or Arabic/non-English content.
- Trusted signer identity or remote C2PA trust.
- Manual Android Galaxy A16 acceptance of the new image/video flows.
- Interactive browser acceptance or final print/PDF acceptance.

## 7. Manual acceptance still pending

Use the updated [Android device acceptance checklist](../mobile/DEVICE-ACCEPTANCE-CHECKLIST.md). Test ordinary and known AI-generated images, short videos, model consent/download/cache, C2PA outcomes, report wording and isolation, SafeLink/QR, Arabic/English layout, Share intake, and PDF save/reopen. A CI pass does not replace these tests.

## 8. Change-control record

- PR #155 remains a draft and is not merged.
- `main` was not changed.
- No production deployment was performed.
- YouTube API or Google Cloud settings were not changed.
- No external company communication or external distribution of project materials was performed.
- No paid service or external media-upload service was used.
