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

- Latest verified workflow: [Android debug build #49](https://github.com/ashrafhanfy1988-svg/virifixo/actions/runs/49245784305).
- Result: successful build and artifact upload for the preceding Android preview source revision.
- Artifact: `virifixo-android-debug` (ZIP, 4,386,211 bytes; expires 2026-12-21).
- APK inside artifact: 4,757,968 bytes.
- APK SHA-256: `432139c486088f95b521fe6e7b68cca59b81c4d117dcea224f0316862b8006a3`.
- A later commit changed only the HTML document title to “VIRIFIXO Android — API Preview”; that exact latest commit has not yet produced a new verified Android build.

CI confirms source assertions, JavaScript syntax checks, Android project generation, APK compilation, and artifact upload for the tested revision. It does not confirm successful installation, live backend connectivity, playback, or operation on a physical phone. Test on a physical Android device before describing the app as device-validated.

## Release and production restrictions

This is an internal debug preview, not a signed release build. Do not publish it to Google Play, merge it into `main`, deploy backend changes, change production services, or incur paid costs without the project owner's separate explicit approval. The existing public website and production API must remain unchanged while this preview is reviewed.
