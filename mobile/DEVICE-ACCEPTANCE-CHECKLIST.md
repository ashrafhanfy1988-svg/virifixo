# VIRIFIXO Android — physical-device acceptance checklist

**Target device:** Samsung Galaxy A16 / Android 16  
**Candidate identity:** `com.virifixo.mobile.safetytest`, version code 6, version name 1.2.3  
**Candidate build:** GitHub Actions run 53287731125 (debug APK; internal evaluation only)  
**Install rule:** install only as an update to the existing VIRIFIXO app after CI confirms the signing-certificate fingerprint. Do not install a differently signed package or a second package ID.

Record PASS / FAIL and the observed result for every item. A screen appearing is not enough; confirm the actual behavior.

## 1. Install and identity

- [ ] Existing VIRIFIXO app updates in place; no duplicate app icon/package is created.
- [ ] App label is VIRIFIXO; version is 1.2.3 / version code 6.
- [ ] Android reports no signature conflict.
- [ ] App launches to its local home screen.
- [ ] Report shortcut is visible and does not clip on a narrow screen.
- [ ] Home presents YouTube, local media, SafeLink, QR Shield and account-security guidance.
- [ ] Account-security guidance states that automated compromise detection is not connected and never asks for credentials.

## 2. Android Share intake

- [ ] From YouTube, use Share → VIRIFIXO with a video URL; the YouTube screen opens with the URL prefilled.
- [ ] No API request runs until the user taps Check with VIRIFIXO.
- [ ] A YouTube channel URL routes to the channel check.
- [ ] From Instagram Reels, TikTok or a browser, use Share → VIRIFIXO; non-YouTube links route to SafeLink and are only prefilled.
- [ ] Sharing never opens the submitted destination automatically.
- [ ] Captions, line breaks and trailing punctuation do not prevent extraction of the first URL.
- [ ] Text with no URL shows a clear message and does not crash.

## 3. YouTube check and report

- [ ] A public video URL returns server-backed public metadata; a channel URL returns public channel metadata.
- [ ] The result panel shows concise source details, publication date and description-link findings where available.
- [ ] Raw channel/video IDs, engagement counters, duration and full description are not presented as verification evidence.
- [ ] Description URLs are checked as local URL text only; no destination fetch, redirect, DNS or reputation check is implied.
- [ ] The unified report opens after a completed check and leads with outcome and next action.
- [ ] Report ID, generation time and per-check time are visible.
- [ ] The report says public metadata does not prove media authenticity, account ownership or account security.
- [ ] Offline/server errors are shown as errors, never as safe results.
- [ ] Embedded playback occurs only after the user explicitly taps the player action.

## 4. Local image analysis

- [ ] Select a JPEG and PNG; confirm local preview, supported metadata and SHA-256.
- [ ] Select WebP or another unsupported format; the report discloses the exact unsupported checks without crashing.
- [ ] On first use, Detectra requests consent before downloading its approximately 43.7 MB model/runtime.
- [ ] Declining the model download or being offline before the model is cached produces NOT PERFORMED / ENGINE UNAVAILABLE, not a clean verdict.
- [ ] After download, confirm the model checksum is verified and Detectra reports its engine/version, model score and limitations.
- [ ] A high score is labeled an AI-likely model signal, not proof; a low score is not proof of human origin or authenticity.
- [ ] C2PA checks embedded JPEG/PNG credentials locally; missing credentials are not interpreted as proof of originality.
- [ ] C2PA signer trust, remote-manifest fetching and external trust lookups remain explicitly disabled.
- [ ] No media bytes are uploaded during C2PA or Detectra analysis.

## 5. Local video analysis

- [ ] Select a short supported video; confirm local playback preview.
- [ ] If consented and the model is available, Detectra screens up to eight evenly sampled frames.
- [ ] The report records frames sampled, frame-level scores and the model limitations.
- [ ] No frame-thumbnail grid or frame images are displayed in the report.
- [ ] The result is explicitly frame-level experimental screening—not a dedicated face-swap/deepfake verdict.
- [ ] Audio is explicitly NOT ANALYZED; no AI-voice or synthetic-speech result is implied.
- [ ] Video analysis failure, unsupported codec or decoder timeout is shown as NOT VERIFIED / ENGINE UNAVAILABLE, not as a clean result.

## 6. SHA-256, SafeLink and QR Shield

- [ ] SHA-256 matches a known external hash for a test file.
- [ ] Files larger than 64 MB clearly report that SHA-256 was not calculated.
- [ ] A normal HTTPS URL is described as having no obvious local indicators, not as guaranteed safe.
- [ ] HTTP, shortened, punycode and suspicious brand-like host indicators are displayed accurately.
- [ ] Sensitive URL parameters are redacted from displayed evidence.
- [ ] QR text and QR images are decoded locally; decoded destinations are not opened automatically.
- [ ] QR image fallback decoding works when BarcodeDetector is unavailable.
- [ ] Malformed/unsupported QR inputs show ERROR / NOT TESTED, not a safe result.

## 7. Reports, PDF, language and stability

- [ ] New Check clears the previous report; image, video, YouTube, SafeLink and QR reports do not mix.
- [ ] The first-screen summary is concise; technical file properties remain in detailed evidence only.
- [ ] No frame thumbnails are included in the report or PDF.
- [ ] Copy and Android Share actions work or provide a usable fallback.
- [ ] PDF export opens Android's Save As picker with `application/pdf` and a `.pdf` filename.
- [ ] Saved PDF is non-empty, opens in a PDF reader and contains the report heading, full text and readable Arabic/English characters.
- [ ] Cancelling the PDF picker creates no file and does not report success.
- [ ] Arabic RTL and English LTR layouts remain readable.
- [ ] Changing an input invalidates the previous result for that input.
- [ ] Repeated checks, large files and malformed media fail gracefully without stale report data.

## 8. Offline and privacy checks

- [ ] First-run model/runtime downloads are disclosed and require user consent.
- [ ] After required assets are cached, disable network and repeat local metadata/hash/media processing.
- [ ] Confirm selected media bytes remain on-device; only public model/runtime assets are downloaded.
- [ ] YouTube API key remains server-side; no scraping or client-side key is introduced.
- [ ] Do not interpret an offline engine failure as a safe result.

## Release decision

CI success is not physical-device acceptance. Do not describe candidate 1.2.3 as device-validated until the owner completes this checklist and records the result. No Google Play publication, merge to `main`, production deployment, YouTube API credential/quota change, paid service, external media upload or company outreach is authorized by this checklist.
