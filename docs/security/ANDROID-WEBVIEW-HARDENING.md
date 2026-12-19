# VIRIFIXO Android WebView hardening

**Status:** The Android preview branch passed GitHub Actions run #50467415522 (22 mobile regression tests, mobile dependency audit with 0 reported vulnerabilities, APK build and signer checks). A follow-up QR Shield change now improves segmented brand-look-alike detection (for example, `paypa1-login.com`); its new regression assertions have been committed, but a CI run for these newest commits is still pending. Physical-device behavior is not yet independently verified.

## Script execution boundary
- The app's main JavaScript has been moved from an inline script block into local `mobile/www/app.js`.
- All app scripts are local assets and loaded with `defer` in document order.
- The Content Security Policy sets `script-src 'self'`; no inline script tags or inline event-handler attributes are present.
- `style-src 'unsafe-inline'` remains because the current interface uses inline CSS and style attributes. This does not grant inline JavaScript execution.

## Network and frame boundary
- `connect-src` permits only the local app origin and the existing HTTPS VIRIFIXO API host.
- `frame-src` permits only the official YouTube and YouTube no-cookie embed hosts.
- `object-src 'none'`, `base-uri 'self'`, and `form-action 'self'` are set.
- `img-src`, `media-src`, and `worker-src` allow local, data, and blob sources needed for local file/QR processing.
- Referrer policy is `strict-origin-when-cross-origin`.
- Capacitor config explicitly sets `server.cleartext=false` and `android.allowMixedContent=false`.

## DOM and external navigation
- Dynamic YouTube metadata and user-provided descriptions are rendered as text, not interpreted as HTML.
- The only remaining `innerHTML` assignment is a fixed, hard-coded SVG avatar string; no user-controlled content is inserted there.
- The channel link uses a validated YouTube channel ID and `rel="noopener noreferrer"`.
- QR payloads and description URLs are not automatically opened.

## Local URL and QR heuristics
- SafeLink and QR Shield reject or flag reserved/non-public host suffixes, local/private IP destinations, and protocol-mismatched non-default ports.
- URL shorteners, punycode, redirect-like parameters, and deceptive host patterns are review indicators only; the tools do not resolve DNS, follow redirects, contact the destination, or prove malware.
- QR payloads are decoded locally and never auto-opened.

## Data handling
- The local media and QR inspection paths do not upload local file bytes.
- The YouTube metadata check sends the public YouTube URL/video ID to the existing VIRIFIXO backend for the current YouTube Data API workflow.
- The optional Web Risk backend adapter is a separate draft and is not connected to the Android UI or configured with an API key.

## Dependency assurance
- Android CI now runs `npm audit --audit-level=high` against the mobile package before building. This is a high/critical severity gate; it does not replace manual review of transitive packages or Android SDK components.

## Remaining verification
- Build and inspect the generated APK after the app.js extraction.
- Install the separate test package on the Galaxy A16 without replacing the existing app.
- Verify CSP does not block YouTube playback, QR/image processing, local video sampling, report export, or API requests.
- Reassess the CSP allowlist if future legitimate providers are added; do not broaden it to arbitrary HTTPS scripts.
