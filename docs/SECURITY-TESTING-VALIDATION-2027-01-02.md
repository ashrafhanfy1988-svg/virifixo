# VIRIFIXO Security Testing & Validation Report — Candidate 6.0

**Validation date:** 2027-01-02  
**Branch:** `feat/youtube-description-link-evidence-2027-01-02`  
**PR:** [#155 — Draft](https://github.com/ashrafhanfy1988-svg/virifixo/pull/155)

## 1. Automated CI result

<badge>PASS — GitHub Actions run 53286703883</badge>

Run: https://github.com/ashrafhanfy1988-svg/virifixo/actions/runs/53286703883

The complete `build-debug-apk` job completed successfully, including:

- JavaScript syntax validation.
- Backend and Android API integration validation.
- Android URL parser regression tests.
- JPEG EXIF sub-IFD parser tests.
- C2PA provenance parser and report interpretation tests.
- Detectra preprocessing, pinned model identity, SHA-256, and score-band tests.
- Website and Android Detectra wiring tests.
- Local video-frame sampling and score aggregation test.
- Mobile dependency audit.
- Android native project generation and debug APK build.
- APK package identity verification.
- APK signer match verification.
- Internal APK artifact upload.

## 2. Detectra model validation

- Model: `TensorFold/detectra-v1`, pinned revision `d8709d3c39aa69ab862748badce0d4a06e90bf4c`.
- Expected SHA-256: `1414b9aafaa01a644ed706224973f09b53a1388282104409862df9893b1b962b`.
- CI downloaded the model, verified the exact SHA-256, created an ONNX Runtime Web/WASM session, and executed a real inference using a dummy tensor.
- Smoke result: `PASS`; input `pixel_values`; output `logit`; dummy-tensor probability `0.0058924371`.

**Interpretation:** this confirms the pinned model loads and executes through the selected runtime. The dummy-tensor probability is not a media classification result and must not be interpreted as evidence about a real image. Classification accuracy, calibration, and false-positive/false-negative rates have not yet been independently validated on a rights-cleared real-world test set.

## 3. Android candidate package

- Package: `com.virifixo.mobile.safetytest`.
- Version: `1.2.3`.
- Version code: `6`.
- APK size: `4,926,729` bytes (under the 8 MB compact-build budget).
- APK SHA-256: `c5124156bd2adc3a14b1c314d9d535441d8d7c3012ce6939026815baca23dfb8`.
- APK signer certificate matched the configured persistent debug signing certificate.
- Artifact ZIP size: `4,553,029` bytes.
- Artifact: [Download internal debug APK ZIP](https://github.com/ashrafhanfy1988-svg/virifixo/actions/runs/53286703883/artifacts/18461067161).

This is an internal debug APK, not a Play Store release package.

## 4. Website candidate

- Isolated Render preview: https://virifixo-evidence-preview-20270102.onrender.com
- Render deploy for candidate commit `643e3039e42f766c3ae9898dbf437ec4f27d163d` reached `live`.
- The preview main page was fetched successfully.
- The Detectra runtime, Detectra preprocessing core, C2PA runtime, and main page assets were fetched successfully from the preview.
- This verifies static asset availability and page content. It does not replace interactive browser tests with real media.

## 5. What this report does not certify

The successful CI run does not certify:
- Antivirus or malware detection; no full AV engine is integrated.
- URL reputation, DNS, redirects, or destination-page scanning.
- Dedicated face-swap/deepfake video detection; video uses an image classifier on eight sampled frames only.
- AI-audio or voice-cloning detection; audio is not analyzed.
- Device/account compromise detection.
- Detectra accuracy on real media or Arabic/non-English content.
- Manual Android Galaxy A16 acceptance of the new Detectra image/video workflows.
- Final print/PDF acceptance on the Android device.

## 6. Manual acceptance still pending

The new candidate must be exercised with rights-cleared ordinary and AI-generated image/video samples in a real browser and on the Samsung Galaxy A16. Confirm first-use model consent, model download/cache, local inference, result wording, report isolation, and print/PDF output. Until then, the candidate is CI-validated but not fully user-accepted.

## 7. Change-control record

- PR #155 remains a draft and is not merged.
- `main` was not changed.
- No production deployment was performed.
- YouTube API or Google Cloud settings were not changed.
- No external company communication was sent.
- The Render static site is an isolated preview only.
