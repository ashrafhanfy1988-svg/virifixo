# VIRIFIXO Safety Test — Galaxy A16 acceptance checklist

**Purpose:** Verify the refreshed Android preview without replacing the existing working VIRIFIXO app.

## Current installation status

- Device target: Samsung Galaxy A16, Android 16.
- Test package ID: `com.virifixo.mobile.safetytest`; expected app label: `VIRIFIXO Safety Test`.
- Current source branch: `feat/android-settings-video-report-2026-12-20`, PR #67.
- Source-level regression checks have passed, but **a successful APK build for the current branch head has not been verified**.
- The previously verified APK from run #287 is an older baseline and does not include all current PR #67 changes. **Do not download or install that older APK as the current report build.**
- Keep the existing `com.virifixo.mobile.apipreview` installation untouched.

## Before any new installation

1. Wait for a successful GitHub Actions Android build on the exact current PR #67 head.
2. Verify the APK SHA-256, package ID, app label, and signing-certificate fingerprint against that run's output.
3. Confirm the artifact belongs to the exact branch head being tested.
4. Only then download the verified APK to the phone's **Downloads** folder.
5. Open **My Files > Downloads** and tap the APK. If Android asks, allow installation from My Files for this installation only, then return to the installer.
6. Install the separate **VIRIFIXO Safety Test** package. Do not uninstall either app or clear app data.
7. If the package/signature check fails or Android reports an installation error, stop and preserve the existing installation.

USB debugging and ADB are optional and are not needed for manual installation after verification.

## On-device checks — after the current APK is verified

### 1. Installation and language
- [ ] A new icon named **VIRIFIXO Safety Test** appears.
- [ ] The original **VIRIFIXO API Preview** app remains installed and opens.
- [ ] The new test app opens without crashing.
- [ ] English and Arabic labels render correctly.
- [ ] Settings > Report management > **Open video report / فتح تقرير الفيديو** opens the combined report.

### 2. YouTube playback and metadata
- [ ] Paste a valid public YouTube video URL.
- [ ] Tap Play without running a VIRIFIXO check; the official embedded YouTube player should load. A report must not be a prerequisite for playback.
- [ ] Return to the app and run **Check with VIRIFIXO**.
- [ ] Confirm title, channel, channel ID, video ID, views, likes, comments, duration, published date, and description appear when returned by the API.
- [ ] Confirm the description is collapsed/expandable and is displayed as text.
- [ ] Change the URL; the old report/details should be cleared and the player should reset.
- [ ] Paste a second valid URL and confirm playback is still available without a report.

### 3. Local report
- [ ] After a successful video check, open the report from the header and from Settings.
- [ ] Confirm video title, channel/page name, channel page, canonical URL, publication date, views, likes, comments, duration, description, metadata receipt time, and source are displayed when available.
- [ ] Confirm explicit limitations: virus/malware scan NOT PERFORMED; account compromise NOT CHECKED; video authenticity NOT ESTABLISHED.
- [ ] Confirm AI-generated/manipulated media, composite images, fraud/impersonation, and fabricated-event checks are marked pending/not analyzed, not presented as clean results.
- [ ] Confirm the report can be refreshed and cleared.
- [ ] Confirm a changed URL or new check does not leave a stale saved report.

### 4. Local image, video, and QR
- [ ] Select a sample JPEG and confirm available EXIF details are displayed.
- [ ] Select a short sample video and confirm the five-frame sampling result appears.
- [ ] Decode a QR image containing `https://example.com`; confirm the payload is shown and is not opened automatically.
- [ ] Check `https://example.com` and `http://example.com` with local SafeLink; inspect the advisory indicators.
- [ ] Check `http://localhost` and confirm the non-public destination is blocked.
- [ ] Confirm SafeLink/QR labels say review/blocked indicators, not a confirmed malware or virus verdict.
- [ ] If practical, disable Wi-Fi/mobile data briefly and confirm local EXIF, QR decode, and local URL analysis still function; restore connectivity before YouTube checks.

## Expected limitations

- The Google Web Risk adapter is not connected to this APK and no provider key is configured.
- No antivirus engine, file malware scan, whole-device scan, account-compromise detector, or universal deepfake detector is active.
- Local SafeLink and QR checks are offline heuristics; they do not resolve DNS, follow redirects, or contact the destination.
- A no-indicator local result does not prove a URL or device is safe.

## Record the result

- [ ] App launches.
- [ ] Playback without report works.
- [ ] Metadata details work.
- [ ] Report opens from Settings and global shortcut.
- [ ] Report fields and explicit limitations are correct.
- [ ] URL change clears stale report.
- [ ] Arabic and English work.
- [ ] JPEG EXIF works.
- [ ] Video five-frame sampling works.
- [ ] QR decode works without auto-open.
- [ ] Local SafeLink behavior works.
- [ ] Original app remains installed and opens.

If a test fails, note the step number, exact message, and screenshot. Do not delete the test app or the original app until the issue is reviewed.
