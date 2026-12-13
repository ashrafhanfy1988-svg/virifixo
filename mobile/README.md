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
- Local file selection and preview are UX prototype behavior only; native content-URI/EXIF/video-frame integration is not yet implemented.
- No login, account backend, subscriptions, Google Play Billing, upload, or live payment.
- No YouTube API key or production secret is bundled.

CI validation: the `Android debug build` workflow completed successfully and uploaded the `virifixo-android-debug` artifact. This confirms APK compilation and artifact upload only; it is not a physical-device acceptance test. Install and test on at least one physical Android device before describing the app as device-validated. Do not publish, submit to Play Console, merge to `main`, change production services, or incur paid costs without explicit owner approval.
