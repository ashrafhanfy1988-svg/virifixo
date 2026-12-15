# VIRIFIXO Android — SafeLink and QR Shield Integration Plan

**Status:** Engineering plan only. Neither feature is integrated into the Android APK yet.
**Target branch:** `android/google-play-prep`
**Release status:** Internal preparation; no merge, deployment, publication, or spending authorized.

## Safety and privacy invariants

- Keep this work isolated from `main`, the public GitHub Pages site, production Render, Cloudflare, Google Cloud, and YouTube API review configuration.
- SafeLink must analyze URL text only. It must not open the destination, resolve DNS, follow redirects, fetch page content, or send the URL to a third-party reputation service.
- QR Shield must decode and classify QR content locally on-device. QR image bytes and decoded payloads must not be uploaded.
- Never auto-open a decoded URL. Require an explicit, informed user action before leaving the app; the first release should provide copy/share controls only after a clear warning.
- Never reveal Wi-Fi passwords or token-bearing query values in the UI, logs, analytics, crash reports, or saved reports.
- Treat heuristic results as indicators, never as a guarantee that a link or QR code is safe.
- Do not request camera permission unless a separately reviewed live-camera feature is implemented. The first integration uses Android photo/document picker input.

## SafeLink — Android behavior

1. Accept a pasted URL or text string; trim surrounding whitespace without changing the destination.
2. Parse using a standards-based URL parser. Reject malformed input and unsupported schemes.
3. Flag, at minimum: non-HTTPS HTTP links, deceptive user-info sections, punycode/Unicode lookalikes, suspicious IP-literal hosts, localhost/private-network destinations, unusual ports, excessive subdomains, shortened-link domains, and credential/token-like query parameters.
4. Display the normalized host and exact reasons for each indicator. Redact sensitive query values and user-info from the result.
5. Do not claim to detect malware, phishing infrastructure, malicious page content, or reputation status. No network lookup is performed.
6. Provide a clear “analysis is heuristic only” notice and a “do not open automatically” interaction model.

## QR Shield — Android behavior

1. Let the user select a QR image through the Android system picker.
2. Decode supported QR images on-device using a reviewed, pinned implementation or supported native API. If decoding is unavailable, explain the limitation and allow manual text paste.
3. Classify decoded payloads: web URLs, shortened URLs, private/local hosts, non-web schemes, Wi-Fi configuration, contact cards, email/telephone/SMS actions, and token-bearing URLs.
4. Mask secrets and passwords by default. Do not persist the raw payload unless a future, explicit local-save action is approved.
5. Never open a decoded destination automatically and never upload the image or payload.
6. Show unsupported, unreadable, oversized, malformed, and multi-code images as safe failure states; do not crash.

## Android integration sequence

- [ ] Review the current SafeLink and QR Shield source from the separate web integration PR and identify platform-specific dependencies.
- [ ] Port pure URL classification logic into an Android-bundled local module; do not copy server routes or staging configuration into the mobile client.
- [ ] Add bilingual SafeLink UI and unit tests.
- [ ] Add QR image picker flow and local decoder; avoid camera permission in the initial scope.
- [ ] Add payload classification and secret redaction tests.
- [ ] Add automated assertions proving the feature has no fetch/XHR/WebSocket/beacon upload path and does not auto-navigate.
- [ ] Add tests for private hosts, IDNs/punycode, shortened URLs, user-info, non-HTTP schemes, Wi-Fi payloads, vCards, mailto/tel/SMS, malformed payloads, and secret masking.
- [ ] Build a new debug APK and inspect the packaged assets and manifest.
- [ ] Run physical-device acceptance tests on the Samsung Galaxy A16 / Android 16: picker access, image decode, offline behavior, RTL, accessibility, lifecycle, and low-memory handling.
- [ ] Capture sanitized test evidence and update the Android evidence register.

## Release gates

- No feature is marked complete based solely on source presence or a passing syntax check.
- CI success proves only the checks that actually ran; it does not prove physical-device behavior.
- No release-signed APK/AAB, Play Console submission, production deployment, or public feature claim until all relevant gates pass and the owner explicitly approves.
- SafeLink and QR Shield must remain separate from YouTube API calls and must not change YouTube API quotas, data handling, or review posture.

## Acceptance matrix

| Area | Required evidence |
|---|---|
| SafeLink URL parsing | Unit tests for valid, malformed, deceptive, private, shortened, and non-web URLs |
| SafeLink privacy | Network inspection confirms no destination or submitted URL is transmitted |
| QR image decoding | On-device decode tests for supported image formats and unreadable images |
| QR payload handling | Unit tests for URL, Wi-Fi, vCard, mailto, tel, SMS, and malformed payloads |
| Secret protection | Tests prove passwords and token values are masked and excluded from logs |
| No auto-open | UI test proves scanning/classification never launches an external app |
| Offline behavior | Both features operate in airplane mode |
| Android UX | Physical-device evidence for picker, Arabic RTL, accessibility, lifecycle, and error states |

## Current known status (2026-12-15)

- A browser-safe, local-only SafeLink URL-analysis module has been added at `mobile/www/safelink.js` and connected to a bilingual SafeLink screen in `mobile/www/index.html`.
- Mobile-specific unit tests are in `test/safelink-mobile.test.js` and are now part of the Android workflow. The latest workflow has passed the JavaScript syntax and SafeLink unit-test steps; the full APK build is still running at the time of this update.
- SafeLink remains a limited heuristic review: it does not fetch destinations, follow redirects, perform malware scanning, or query reputation services. Its UI explicitly warns that a low-indicator result does not prove safety.
- QR Shield is still not integrated into the Android app. The web implementation depends on `BarcodeDetector`, whose availability in Android WebView is not guaranteed; do not enable a QR feature until a pinned, offline-capable decoder is selected and tested on the target Android version.
- The separate web/staging PR's tests do not count as Android integration or device acceptance. Physical-device testing on the Samsung Galaxy A16 / Android 16 remains outstanding.
