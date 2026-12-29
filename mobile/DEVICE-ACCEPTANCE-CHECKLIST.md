# VIRIFIXO Android — physical-device acceptance checklist

**Target device:** Samsung Galaxy A16 / Android 16  
**Candidate identity:** `com.virifixo.mobile.safetytest`, version code 4, version name 1.2.1  
**Install rule:** install only as an update to the existing VIRIFIXO app after CI confirms the existing upload-certificate fingerprint. Do not install a differently signed package or a second package ID.

For each item, record PASS / FAIL and the observed result. A screen appearing is not enough; confirm the actual behavior.

## 1. Install and identity

- [ ] Existing VIRIFIXO app updates in place; no duplicate app icon/package is created.
- [ ] App label is VIRIFIXO.
- [ ] App version is 1.2.1 / version code 4.
- [ ] Android reports no signature conflict and no unexpected reinstallation prompt.
- [ ] App launches with network disabled and reaches its local home screen.

## 2. Android Share intake

- [ ] From the YouTube app, use Share → VIRIFIXO with a video URL.
- [ ] VIRIFIXO opens on the YouTube screen and pre-fills the URL.
- [ ] No API request runs until the user taps Check with VIRIFIXO.
- [ ] A YouTube channel URL routes to the channel check.
- [ ] From Instagram Reels, TikTok or a browser, use Share → VIRIFIXO.
- [ ] Non-YouTube links route to SafeLink and are only prefilled.
- [ ] Sharing never opens the submitted destination automatically.
- [ ] Shared text with a caption, line break or trailing punctuation still extracts the first web URL.
- [ ] A message with no URL shows a clear message and does not crash.

## 3. YouTube check and report

- [ ] A valid public video URL returns the current server-backed metadata.
- [ ] A valid channel URL returns channel metadata.
- [ ] The unified report opens automatically after a completed check.
- [ ] The first lines show the outcome and next action before technical details.
- [ ] Report ID, generation time and per-check time are visible.
- [ ] The report clearly says metadata does not prove authenticity or account security.
- [ ] An offline or server error is shown as ERROR, never as a safe result.
- [ ] The report button remains available after a completed check.
- [ ] Embedded playback occurs only after the user explicitly taps the player action.

## 4. Local image and video

- [ ] Select a JPEG image and run analysis; confirm preview and supported EXIF observations.
- [ ] Select a PNG/WebP image; unsupported EXIF parsing is disclosed without failure.
- [ ] Select a short video; confirm local preview only and verify no frame extraction or thumbnails are generated.
- [ ] Run known C2PA fixtures: no manifest, valid manifest with signer trust unchecked, and invalid signature; confirm each distinct result.
- [ ] Confirm C2PA runs with remote manifest fetching and OCSP lookups disabled.
- [ ] SHA-256 matches a known external hash for a test file.
- [ ] A file larger than 64 MB clearly reports that SHA-256 was not calculated.
- [ ] Report excludes filename, MIME type, file size, dimensions, duration and frame thumbnails.
- [ ] Report says malware scanning and AI/manipulation analysis were not performed.
- [ ] Airplane-mode testing confirms local media analysis does not require upload or network access.

## 5. SafeLink and QR Shield

- [ ] A normal HTTPS URL is reported as having no known local indicators, not as guaranteed safe.
- [ ] HTTP, shortened, punycode and suspicious brand-like host indicators are displayed accurately.
- [ ] Sensitive URL parameters are redacted from displayed evidence.
- [ ] QR text is analyzed locally; decoded destinations are not opened.
- [ ] A QR image is decoded locally by BarcodeDetector or the bundled jsQR fallback.
- [ ] QR image report includes SHA-256 and the exact-byte scope.
- [ ] Malformed/unsupported images show ERROR or NOT TESTED, not a safe result.

## 6. Reports, language and stability

- [ ] Report Copy works or provides a usable manual-copy fallback.
- [ ] Share report opens the Android share sheet when supported.
- [ ] Save report creates a plain-text report file and the saved file opens with the expected report text.
- [ ] Print / Save as PDF opens the Android system print destination from the installed WebView; if it does not open, record FAIL.
- [ ] Save and open the actual PDF; verify the summary, next action, expanded evidence, and limitations are present.
- [ ] Repeat PDF export in Arabic and English; verify RTL/LTR layout and no clipped content.
- [ ] Arabic and English labels, alignment and direction remain readable.
- [ ] Changing an input invalidates the prior result for that input.
- [ ] Repeated checks do not crash, freeze or retain stale reports.
- [ ] Large files and malformed media fail gracefully.

## Release decision

Do not describe the app as device-validated until the owner completes the checklist and records the result. Do not publish to Google Play, merge to `main`, deploy production, or change YouTube API credentials/quota settings as part of this acceptance test.
