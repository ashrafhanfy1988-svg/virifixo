# VIRIFIXO Android API Preview

Status: debug APK compilation and CI integration checks succeeded. Physical-device acceptance testing is still pending. Internal preview only; this branch is not a production release.

The Android app is a separate Capacitor package under `mobile/`. It does not replace the public website or the existing backend. The public website and production service have not been changed by this branch.

## Current implemented features

- Bilingual English/Arabic mobile interface.
- Public YouTube video and channel URL validation.
- YouTube metadata request through the VIRIFIXO backend endpoint `POST /api/verify`; the YouTube API key remains server-side and is not bundled in the APK.
- Embedded YouTube playback through the privacy-enhanced `youtube-nocookie.com` player, separately from metadata verification.
- Local image/video selection and preview within the app.
- Limited JPEG EXIF text-field reading (camera make/model, software, original date, and GPS-metadata presence).
- Five evenly spaced video-frame samples generated locally through browser media/canvas APIs.
- Cancellation of an in-flight metadata request when the user changes the URL, and protection against stale responses overwriting a newer result.

## Privacy and scope limits

- Selected local image/video files are processed in the app; the local-media flow does not upload them.
- YouTube metadata requests send only the selected public URL and media type to the VIRIFIXO backend.
- No YouTube API key, OAuth client secret, or production credential is bundled in the app.
- No user login, account backend, subscriptions, Google Play Billing, live payment, or purchase flow is active.
- Metadata and file properties are indicators only; they do not independently prove authenticity or manipulation.
- EXIF support is limited and does not validate metadata integrity.
- Frame sampling depends on the Android WebView's supported decoder and available memory; it is not a forensic-grade decoder.
- Native Android content-URI integration and broader image metadata support remain future work.

## Build environment

- Node.js 24.x
- Capacitor 9.2.0 (core, Android, and CLI)
- JDK 21 in CI
- Android SDK Platform 36

The native Android project is generated in CI from the pinned Capacitor packages.

## Reproduce the debug build

From this directory:

```bash
npm install --no-audit --no-fund
npx cap add android
npx cap sync android
cd android
./gradlew assembleDebug
```

On Windows use `gradlew.bat assembleDebug`.

Expected output: `mobile/android/app/build/outputs/apk/debug/app-debug.apk`.

## Latest verified CI build

- Latest successful workflow at the time of this update: [Android debug build #157](https://github.com/ashrafhanfy1988-svg/virifixo/actions/runs/49777218725).
- Result: 18 Android security regression tests passed; persistent debug signing configuration succeeded; Gradle `assembleDebug` completed successfully; artifact upload succeeded.
- Artifact: `virifixo-android-debug`, artifact ID `16987099301`, ZIP size 4,402,079 bytes.
- Artifact ZIP SHA-256: `6ab05fbbb27ddda14775918f660e3e8110e62b7b1736baba2304fecaf94212d2`.
- Extracted APK: 4,774,403 bytes; APK SHA-256: `2905f516e5b036a55e988ca44a8a0eeee60bab1d516d846fbc7b781367bd9e2e`.
- Extracted APK signer certificate SHA-256: `01efc3a7426f361c7c1e880d26beb98e22e77f627e4e7c05b792c0834c5823d1`.
- Manifest inspection confirmed package ID `com.virifixo.mobile.apipreview`, version `1.0` (versionCode 1), minSdk 26, targetSdk 35, and only the INTERNET platform permission plus an AndroidX internal receiver permission. The debug manifest is debuggable and allows backup; release policy must be reviewed separately.
- The CI logs show persistent signing secrets were available and masked. The certificate fingerprint has not yet been compared with the owner's local keystore fingerprint or the certificates of apps currently installed on the Galaxy A16. Do not attempt an update until those comparisons are completed.
- This proves automated tests, debug compilation, artifact creation, and that a signer certificate is embedded in the APK. It does not prove installation, live backend connectivity, YouTube playback on this exact build, physical-device behavior, Play policy compliance, or production release readiness.

## Release and production restrictions

This is an internal debug preview, not a signed release build. Do not publish it to Google Play, merge it into `main`, deploy backend changes, change production services, or incur paid costs without the project owner's separate explicit approval. The existing public website and production API must remain unchanged while this preview is reviewed.
