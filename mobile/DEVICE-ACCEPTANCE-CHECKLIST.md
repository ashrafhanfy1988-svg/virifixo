# VIRIFIXO Android — physical-device acceptance checklist

**Target device:** Samsung Galaxy A16 / Android 16  
**Candidate identity:** `com.virifixo.mobile.safetytest`, version code 3, version name 1.2.0  
**Install rule:** install only as an update to the existing VIRIFIXO app after CI confirms the existing upload-certificate fingerprint. Do not install a differently signed package or a second package ID.

For each item, record PASS / FAIL and the observed result. A screen appearing is not enough; confirm the actual behavior.

## 1. Install and identity

- [ ] Report shortcut is visible in the home header and does not clip on a narrow screen.
- [ ] Home presents YouTube, local media, link/scam indicators, and account-security guidance without scrolling to hidden controls.
- [ ] QR Shield is reachable from the home page and bottom navigation.
- [ ] Account-security guidance states that automated compromise detection is not connected and never asks for credentials.
- [ ] SafeLink wording describes URL-text indicators only, not confirmed fraud or malware.

- [ ] Existing VIRIFIXO app updates in place; no duplicate app icon/package is created.
- [ ] App label is VIRIFIXO.
- [ ] App version is 1.2.0 / version code 3.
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
- [ ] The three prominent report indicators show Safety, Authenticity, and Source independently.\n- [ ] YouTube success shows Safety NOT CHECKED, Authenticity NOT ESTABLISHED, and Source YOUTUBE METADATA.\n- [ ] YouTube failure shows no safety clearance and Source NOT RETRIEVED.\n- [ ] The report clearly says metadata does not prove authenticity or account security.
- [ ] An offline or server error is shown as ERROR, never as a safe result.
- [ ] The report button remains available after a completed check.
- [ ] Embedded playback occurs only after the user explicitly taps the player action.

## 4. Local image and video

- [ ] Select a JPEG image and run analysis; confirm preview and supported EXIF observations.
- [ ] Select a PNG/WebP image; unsupported EXIF parsing is disclosed without failure.
- [ ] Select a short video; confirm local preview and five local frame samples.
- [ ] SHA-256 matches a known external hash for a test file.
- [ ] A file larger than 64 MB clearly reports that SHA-256 was not calculated.
- [ ] Report excludes filename, MIME type, file size, dimensions, duration and frame thumbnails.
- [ ] Image report shows Safety NOT CHECKED, Authenticity NOT ESTABLISHED, and Source NOT IDENTIFIED.\n- [ ] Video report shows the same three honest states; frame samples do not establish authenticity.\n- [ ] Report says malware scanning and AI/manipulation analysis were not performed.
- [ ] Airplane-mode testing confirms local media analysis does not require upload or network access.

## 5. SafeLink and QR Shield

- [ ] A normal HTTPS URL is reported as having no obvious URL-text indicators, not as guaranteed safe.\n- [ ] SafeLink shows NO OBVIOUS FLAGS only for its limited URL-text review; Authenticity remains NOT CHECKED and Source is URL HOST ONLY.\n- [ ] A flagged SafeLink URL shows REVIEW REQUIRED, not confirmed malware or fraud.\n- [ ] A rejected or incomplete URL shows Safety NOT CHECKED, not a completed review.
- [ ] HTTP, shortened, punycode and suspicious brand-like host indicators are displayed accurately.
- [ ] Sensitive URL parameters are redacted from displayed evidence.
- [ ] QR text is analyzed locally; decoded destinations are not opened.\n- [ ] QR review reports only limited payload indicators; it does not claim destination safety or verified source identity.
- [ ] A QR image is decoded locally by BarcodeDetector or the bundled jsQR fallback.
- [ ] QR image report includes SHA-256 and the exact-byte scope.
- [ ] Malformed/unsupported images show ERROR or NOT TESTED, not a safe result.

## 6. Reports, language and stability

- [ ] Report Copy works or provides a usable manual-copy fallback.
- [ ] Share report opens the Android share sheet when supported.
- [ ] Save report creates a plain-text report file; native PDF export is not part of this candidate.
- [ ] Arabic and English labels, alignment and direction remain readable.\n- [ ] Switching language while viewing the report refreshes all three indicator labels, statuses, and explanations.\n- [ ] Copied and saved reports include the same three indicators shown on screen.
- [ ] Changing an input invalidates the prior result for that input.
- [ ] Repeated checks do not crash, freeze or retain stale reports.
- [ ] Large files and malformed media fail gracefully.

## Release decision

Do not describe the app as device-validated until the owner completes the checklist and records the result. Do not publish to Google Play, merge to `main`, deploy production, or change YouTube API credentials/quota settings as part of this acceptance test.
