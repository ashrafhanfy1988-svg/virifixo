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

## Security preview: SafeLink and QR Shield

- SafeLink sends a user-approved URL string to the VIRIFIXO API for limited URL-text indicator analysis. It does not visit the destination, follow redirects, expand short links, or perform DNS, certificate, reputation, or malware scanning.
- QR Shield analyzes decoded QR payloads locally in the app. Image decoding uses the Android WebView Barcode Detection API when available; unsupported WebViews fail closed and ask the user to provide decoded text instead. QR images are not uploaded.
- QR payloads are not opened automatically. Sensitive token-like content is not displayed in the results; QR image payloads are not copied into the visible text input.
- This is a limited warning tool, not an antivirus, malware scanner, or guarantee that a link is safe.

**Integration status:** the Android SafeLink screen currently targets `POST /api/safelink/analyze`, but that route exists only on the isolated backend development branch and is not present on the current production service. SafeLink server analysis therefore cannot be treated as live in the APK until a separately approved backend integration and deployment. The current branch does not change production.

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

- Latest verified workflow: [Android debug build #78](https://github.com/ashrafhanfy1988-svg/virifixo/actions/runs/49503103883).
- Result: successful debug APK compilation and artifact upload for the EXIF sub-IFD integration revision.
- Artifact: `virifixo-android-debug` (ZIP, 4,386,530 bytes; expires 2026-12-22).
- Artifact SHA-256: `fec513a88dde4d8781565fb764e9d197fbd5a348b8b207cc1196a77b96b42aef`.
- The ZIP contains the debug APK produced by this workflow. Retrieve it from the workflow run's Artifacts section.

CI confirms source assertions, JavaScript syntax checks, URL parser tests, EXIF regression tests, Android project generation, APK compilation, and artifact upload for this exact revision. It does not confirm successful installation, live backend connectivity, playback, or operation on a physical phone. Test on a physical Android device before describing the app as device-validated.

## Release and production restrictions

This is an internal debug preview, not a signed release build. Do not publish it to Google Play, merge it into `main`, deploy backend changes, change production services, or incur paid costs without the project owner's separate explicit approval. The existing public website and production API must remain unchanged while this preview is reviewed.
