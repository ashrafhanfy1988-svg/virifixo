# VIRIFIXO Safety Test — Galaxy A16 acceptance checklist

**Purpose:** Verify the refreshed Android preview without replacing the existing working VIRIFIXO app.

## Before installation

- Device target: Samsung Galaxy A16, Android 16.
- Save the CI-verified APK as '%USERPROFILE%\Downloads\virifixo-android-safety-test.apk'.
- Save INSTALL-SIDE-BY-SIDE-TEST.ps1 in the same Downloads folder.
- Enable USB debugging and authorize this PC.
- Connect only one Android device.
- Open PowerShell in Downloads and run:

~~~powershell
Set-ExecutionPolicy -Scope Process Bypass
.\INSTALL-SIDE-BY-SIDE-TEST.ps1 -ExpectedApkSha256 "75a16fe16c209cf850778a89b15f092af4094d1057396d1eb83c395056aae853"
~~~

The script checks the exact APK SHA-256, package ID, app label, signer fingerprint, the existing app, and the installed package list. It installs and launches only 'com.virifixo.mobile.safetytest'. It does not uninstall or update 'com.virifixo.mobile.apipreview'.

If any check fails, stop and share the exact error. Do not uninstall the existing app.

## On-device checks

### 1. Installation and language
- [ ] A new icon named **VIRIFIXO Safety Test** appears.
- [ ] The original **VIRIFIXO API Preview** app remains installed and opens.
- [ ] The new test app opens without crashing.
- [ ] English and Arabic labels render correctly.

### 2. YouTube playback and metadata
- [ ] Paste a valid public YouTube video URL.
- [ ] Tap Play without running a VIRIFIXO check; the official embedded YouTube player should load. A report must not be a prerequisite for playback.
- [ ] Return to the app and run **Check with VIRIFIXO**.
- [ ] Confirm title, channel, channel ID, video ID, views, likes, comments, duration, published date, and description appear when returned by the API.
- [ ] Confirm the description is collapsed/expandable and is displayed as text.
- [ ] Change the URL; the old report/details should be cleared and the player should reset.
- [ ] Paste a second valid URL and confirm playback is still available without a report.

### 3. Local report
- [ ] After a successful video check, the Create / Share report button appears.
- [ ] Create the bilingual report and inspect the video identity, metadata source, timestamp, and limitations.
- [ ] Copy the report.
- [ ] Use Android Share.
- [ ] Save/export the report.
- [ ] Confirm the report does not claim antivirus, account safety, or AI-origin verification where those checks were not performed.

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
- [ ] Report create/copy/share/save works.
- [ ] URL change clears stale report.
- [ ] Arabic and English work.
- [ ] JPEG EXIF works.
- [ ] Video five-frame sampling works.
- [ ] QR decode works without auto-open.
- [ ] Local SafeLink behavior works.
- [ ] Original app remains installed and opens.

If a test fails, note the step number, exact message, and screenshot. Do not delete the test app or the original app until the issue is reviewed.
