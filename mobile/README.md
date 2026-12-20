# VIRIFIXO Android application shell

Status: CI debug APK build and packaged-asset checks passed in run #50623806972; physical-device testing is pending. Internal testing only. This is a separate Capacitor application under `mobile/`; the existing `android/` folder remains engineering documentation and the UX prototype. The public website and production API are unchanged.

## Pinned JavaScript toolchain

- Node.js 24.x (Capacitor 9 requirement)
- `@capacitor/core` 9.2.0
- `@capacitor/android` 9.2.0
- `@capacitor/cli` 9.2.0
- Android Studio 2026.1.4 or newer
- Android SDK Platform 36 (install through Android Studio SDK Manager)
- Use the JDK bundled with Android Studio; CI uses Temurin JDK 21 pending confirmation against the generated Gradle wrapper.

Capacitor 9 officially documents Node.js 24+, Android Studio 2026.1.4 minimum, and Android SDK API 26+; API 36 is the stable platform target selected for this build. The Android project is generated from the pinned Capacitor packages rather than hand-maintaining Gradle files. The CI build uses Android SDK Platform 36 and Temurin JDK 21.

## Build locally

From this directory:

```bash
npm install --no-audit --no-fund
npx cap add android
npx cap sync android
cd android
./gradlew assembleDebug
```

On Windows use `gradlew.bat assembleDebug`.

Expected debug APK: `mobile/android/app/build/outputs/apk/debug/app-debug.apk`.

## Signing and release-readiness policy

- CI currently produces an **internal debug APK**. A runner-generated debug key may change between runs; such an APK is not guaranteed to install as an update over a build signed by another key.
- The optional `ANDROID_DEBUG_KEYSTORE_BASE64` workflow secret is for repeatable **debug-only** signing. It is not a Play Store signing key and must never be reused as the release key.
- No release keystore, release passwords, or release signing workflow is configured yet. Do not label any current APK as a release candidate or upload it to Google Play.
- Before a release build, the owner must create and retain a dedicated Android release keystore offline, keep at least two secure backups, and record its SHA-256 certificate fingerprint. The keystore and passwords must never be committed to Git, included in an APK, or pasted into chat.
- Only after owner approval should a separate release workflow be implemented using protected GitHub Actions secrets (keystore file, store password, key alias, and key password). The workflow must verify the signing certificate fingerprint and produce a signed release artifact; the exact same private key must be preserved for every future app update.
- Release signing, Google Play upload, public distribution, and paid services remain blocked pending explicit owner approval.

## TRUST GATE file-signature review

The isolated TRUST GATE prototype performs a bounded, local header-signature check for common JPEG, PNG, GIF, WebP, PDF, ZIP, MP4/QuickTime, HEIF/AVIF, EBML containers (including WebM/Matroska), WAV, MP3, OGG, FLAC, BMP, and TIFF files. It compares recognized signatures with known filename extensions and declared MIME types and reports mismatches or unrecognized headers.

This is only a short-header consistency check. It does not parse or validate the complete file structure, detect embedded payloads, scan for malware, or certify a file as safe. Unsupported signatures remain inconclusive. The original file stays on-device and is not uploaded or executed.

Automated unit tests cover recognized PNG signatures, extension/MIME spoofing, and unrecognized binary data. A successful CI build is not a substitute for Galaxy A16 runtime, malformed-file, low-memory, or broader format-compatibility testing.

## Current scope and limitations

- Bundled bilingual UX shell; no remote website dependency.
- YouTube input currently validates URL format only; it does not call the YouTube API.
- Local image/video selection and preview run inside the app's WebView using the device file picker; no upload is performed.
- The current prototype reads a limited set of JPEG EXIF text fields (camera make/model, software, original date, and GPS-metadata presence). It is not a complete EXIF parser and does not validate metadata integrity.
- The current prototype samples five evenly spaced video frames locally using browser media/canvas APIs. Frame sampling depends on the device's supported video decoder and available memory; it is not a forensic-grade decoder.
- Native Android content-URI integration and broader image metadata support remain future work.
- No login, account backend, subscriptions, Google Play Billing, upload, or live payment.
- No YouTube API key or production secret is bundled.

CI validation: Android debug build #9 completed successfully on 2026-12-13 and uploaded the `virifixo-android-debug` artifact (about 4.38 MB; SHA-256 `22d62f65d1dcd1c30935f45f883435b0e9b92de67a38e21b904f9cca630c9171`). Run: https://github.com/ashrafhanfy1988-svg/virifixo/actions/runs/49083993136. This confirms APK compilation and artifact upload only; it is not a physical-device acceptance test. Install and test on at least one physical Android device before describing the app as device-validated. Do not publish, submit to Play Console, merge to `main`, change production services, or incur paid costs without explicit owner approval.

Android debug build #10 also completed successfully on 2026-12-13. Run: https://github.com/ashrafhanfy1988-svg/virifixo/actions/runs/49084191288. Artifact: `virifixo-android-debug` (4,380,900 bytes; SHA-256 `57cb9a5056a18fc258333f3232607dfc0643f43a00d7f2c843e07ccb01ee87a6`). This is a separate internal debug artifact and still requires physical-device installation and acceptance testing. Artifact retention expires 2026-12-20.

Latest TRUST GATE verification (2026-12-20): workflow run #50623806972 succeeded, including the combined URL/file report regression test, JavaScript checks, mobile unit tests, local-only SafeLink/QR Shield assertions, Android manifest privacy checks, APK assembly, and artifact upload. The downloaded APK was inspected directly: 4,857,339 bytes; SHA-256 `51a999e69d8720c19eeee00ffa3aea37900d871b96af6520725be9dcf4bd008e`. The packaged HTML contains separate URL/file result storage and combines both into one TRUST GATE report section. This is a package-content check, not a physical-device runtime test or a security certification. Run: https://github.com/ashrafhanfy1988-svg/virifixo/actions/runs/50623806972.

## TRUST GATE interpretation rules (2026-12-20)

- A recognized file signature means only that the initial bytes match a known container or format marker; it does not establish that the complete file is well-formed or benign.
- Filename extensions and MIME values are supplied or inferred labels, not cryptographic evidence. A match between them and a header is consistency evidence only.
- A mismatch is a warning that the file's labels and detected header disagree. It is not, by itself, proof of malicious intent.
- An unknown header is **inconclusive**, not automatically malicious and not automatically safe.
- Do not open, execute, extract, or preview a suspicious file solely because TRUST GATE reports a matching signature. Keep operating-system and application protections enabled.
- Future antivirus integration must be a separate, explicitly named scan with a documented engine, signature freshness, scan coverage, and failure state. Never turn the current header check into a green “virus-free” result.
