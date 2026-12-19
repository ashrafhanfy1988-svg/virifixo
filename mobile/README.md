# VIRIFIXO Android application shell

Status: debug APK build succeeded in CI; physical-device testing is pending. Internal testing only. This is a separate Capacitor application under `mobile/`; the existing `android/` folder remains engineering documentation and the UX prototype. The public website and production API are unchanged.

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
