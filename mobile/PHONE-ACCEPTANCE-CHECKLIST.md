# VIRIFIXO Safety Test — Galaxy A16 acceptance checklist

**Purpose:** Verify the refreshed Android preview without replacing the existing working VIRIFIXO app.

## Verified package to use

- Device target: Samsung Galaxy A16, Android 16.
- Package ID: `com.virifixo.mobile.safetytest`; app label: `VIRIFIXO Safety Test`.
- Latest verified build: GitHub Actions run #287, 20 December 2026: https://github.com/ashrafhanfy1988-svg/virifixo/actions/runs/50592378828
- APK SHA-256: `87f7ff473d939df248d25e7ac50352915e530b7e46be6a7b0f32df6a8319437a`.
- Signer SHA-256: `01efc3a7426f361c1c1e880d26beb98e22e77f627e4e7c05b792c0834c5823d1` (matches the persistent CI keystore).
- The original `com.virifixo.mobile.apipreview` package is separate and must remain installed.

## Installation — USB is not required

1. Download the verified `app-debug.apk` to the phone's **Downloads** folder.
2. Open **My Files > Downloads** and tap `app-debug.apk`.
3. If Android asks, allow installation from **My Files** for this installation only, then return to the installer.
4. Install **VIRIFIXO Safety Test**. It is a separate package and should appear alongside the original app.
5. Do not uninstall either app. If Android reports that the app cannot be installed, stop and send the exact message; do not clear app data or remove the original app.

The APK checksum above must match the downloaded file before installation. The CI run verified the package ID, app label, and persistent signing certificate. USB debugging and ADB are optional and are not needed for this manual installation route.

## Optional Windows/ADB installation

Only if USB is already working: save the APK as `%USERPROFILE%\\Downloads\\virifixo-android-safety-test.apk` and `INSTALL-SIDE-BY-SIDE-TEST.ps1` in the same folder, then run:

~~~powershell
Set-ExecutionPolicy -Scope Process Bypass
.\\INSTALL-SIDE-BY-SIDE-TEST.ps1 -ExpectedApkSha256 "87f7ff473d939df248d25e7ac50352915e530b7e46be6a7b0f32df6a8319437a"
~~~

The helper checks the exact APK SHA-256, package ID, app label, signer fingerprint, authorized device, and preservation of existing VIRIFIXO packages. It does not uninstall the original app.

## On-device checks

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

### 4. Local image, video, and QR
- [ ] Select a sample JPEG and confirm available EXIF details are displayed.
- [ ] Select a short sample video and confirm the five-frame sampling result appears.
- [ ] Decode a QR image containing 'https://example.com'; confirm the payload is shown and is not opened automatically.
- [ ] Check 'https://example.com' and 'http://example.com' with local SafeLink; inspect the advisory indicators.
- [ ] Check 'http://localhost' and confirm the non-public destination is blocked.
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
