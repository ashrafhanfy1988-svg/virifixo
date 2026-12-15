# Android SafeLink and QR Shield integration plan

Date: 2026-12-15

## Purpose

Define a safe, testable path for adding SafeLink and QR Shield to the Android API Preview without changing the public website, production API, YouTube API configuration, or YouTube review posture.

## Current verified starting point

- The Android API Preview is a Capacitor webview app in `mobile/www/index.html`.
- Its YouTube check sends a public YouTube URL to the existing VIRIFIXO API; the API key remains server-side.
- Its image/video preview and JPEG EXIF/video-frame inspection run locally in the webview.
- SafeLink consent and URL-redaction behavior exist as separate draft work (PR #39); they are not yet wired into the Android UI.
- QR Shield input validation and local QR payload handling exist as separate draft work (PR #40); they are not yet wired into the Android UI.
- Current Android preview does not include a QR decoder dependency or a verified native QR scanning bridge. Browser `BarcodeDetector` support must not be assumed in Android WebView.

## Integration design

### SafeLink

1. Add a dedicated SafeLink screen, separate from YouTube verification.
2. Accept one URL as text; reject malformed URLs, embedded credentials, unsupported schemes, and invalid host forms before any network action.
3. Display a clear disclosure that the normalized/redacted URL will be sent to the VIRIFIXO analysis API only after explicit affirmative consent.
4. Keep the consent control unchecked by default. No request may occur on input, paste, screen open, or classification alone.
5. Reuse the reviewed SafeLink URL-normalization, redaction, and classification module from the security branch; do not duplicate or weaken its logic.
6. Do not fetch the destination, follow redirects, load page content, or open the link automatically.
7. Label the result as an advisory structural review, not a malware verdict. A clean result is not proof of safety.

### QR Shield

1. Add a separate QR Shield screen with a local image picker and optional camera flow only after a native scanner is selected and reviewed.
2. Keep QR image bytes and decoded payloads on-device. Do not upload either to the API.
3. Reuse the reviewed QR decoder and its existing limits: JPEG/PNG/WebP only, 10 MiB maximum image size, 40-megapixel ceiling, 4,096-character payload limit, and at most 20 decoded payloads.
4. Do not automatically open decoded URLs. Present each decoded payload as text and let the user copy it or explicitly choose a later, separately reviewed action.
5. If the Android runtime lacks the chosen decoder capability, fail closed with a clear unsupported message; do not silently fall back to remote decoding.

## Required implementation sequence

1. Identify the exact source files and exported interfaces for the reviewed SafeLink and QR Shield modules.
2. Add those modules to the Android build in a reproducible, offline-safe way; pin any dependency and verify its license and supply-chain provenance.
3. Add bilingual navigation and screens, keeping SafeLink and QR Shield separate from the YouTube workflow.
4. Add unit tests for consent ordering, URL redaction, malformed inputs, supported image formats, resource bounds, and no-auto-open behavior.
5. Add Android WebView/native tests proving QR decoding is local and SafeLink sends nothing before consent.
6. Run Node 20/22 CI, Android debug build, and static/runtime checks.
7. Produce a uniquely identified debug APK and record its SHA-256 before requesting physical-device testing on Samsung Galaxy A16.
8. Keep the changes in a draft PR. No merge, release, production deployment, billing, Play Store submission, or YouTube review configuration changes.

## Acceptance evidence

- SafeLink: network log proves zero outbound requests before consent; after consent, only the redacted URL is sent to the intended VIRIFIXO endpoint; no destination fetch or redirect occurs.
- QR Shield: network log proves the selected image and decoded payload never leave the device; limits and malformed-file cases are covered; decoded URLs are never auto-opened.
- Android: both English and Arabic UI paths work; back navigation, lifecycle, offline behavior, and permission prompts are checked on a physical device.
- Build identity: commit SHA, workflow run, artifact name, APK SHA-256, device model, Android version, and PASS/FAIL/NOT TESTED status are recorded.

## Explicit non-claims

These tools do not constitute antivirus, malware disinfection, a complete phishing reputation service, or proof that a URL/file is safe. No YouTube/Google affiliation, endorsement, or approval is implied.
