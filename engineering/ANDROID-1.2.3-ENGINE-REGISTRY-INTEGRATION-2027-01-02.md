# Android 1.2.3 Local Engine Registry Integration — 2 January 2027

## Branch and base
Branch: `engineering/android-1.2.3-engine-registry-2027-01-02`
Base: `integration/c2pa-android-1.2.3-2027-01-02`

This branch retains the 1.2.3 C2PA candidate and adds the evidence-scoped local SafeLink/QR registry. It is not merged or deployed.

## Changes
- Added `mobile/www/verification-engine-registry.js`.
- Loaded it before `security-tools.js`.
- SafeLink and QR reports now include structured engine evidence: status, engine/version, timestamp, input scope, coverage, indicators, privacy mode and limitations.
- Existing local analyzers remain local; no URL is sent to PhishTank or any external reputation provider.
- The registry continues to label AI image/video/audio, antivirus and C2PA (where not actually run by the C2PA adapter) according to the specific check status. The registry's general C2PA placeholder is NOT_TESTED; the separate C2PA module remains an independent provenance check.
- Added regression tests for conservative status mapping, private destinations, QR token redaction and URL query-token redaction.

## CI evidence
- Android debug build workflow run: https://github.com/ashrafhanfy1988-svg/virifixo/actions/runs/53269905938
- Conclusion: **success**.
- Mobile Node tests: **110 passed, 0 failed**.
- C2PA adapter tests: **9 passed, 0 failed**.
- JavaScript syntax and API integration checks passed.
- APK identity: `com.virifixo.mobile.safetytest`, versionCode 6, versionName 1.2.3.
- APK size: **8,649,569 bytes**.
- Persistent signing certificate verified.
- This is an internal CI artifact only; physical-device acceptance is still required.

## Important boundaries
- No merge, production deployment, YouTube API/Google Cloud change or external company communication.
- No AI image/video/audio engine or antivirus engine has yet been integrated into the Android app.
- RAIW is currently a separately smoke-tested candidate in CI using two public fixtures, not yet part of the APK.
- The build passing does not prove installation or runtime performance on Samsung Galaxy A16.

## Next
1. Complete an isolated Android feasibility proof for RAIW local image detection using Chaquopy and ONNX Runtime Android, measuring APK/runtime impact before deciding whether to include it.
2. If the proof is acceptable, add an opt-in local model download and local-only image inference path.
3. Continue separate evaluation for video/audio detectors and malware engine.


## Follow-up fail-closed correction — 2 January 2027
- Corrected the Android engine registry so a generic QR web URL result of `REVIEW` is reported as `INCONCLUSIVE`, not `NO_OBVIOUS_FLAGS`. No DNS, reputation, destination, malware or page-content inspection was performed.
- Unknown QR payload verdicts now remain `INCONCLUSIVE` rather than being silently mapped to a clean-looking state.
- Private / invalid URL inputs are `NOT_CHECKED` with `URL_INPUT_REJECTED`; unexpected SafeLink analyzer exceptions are `ERROR` with `LOCAL_URL_ANALYZER_ERROR`.
- Unconnected critical engines now carry machine-readable `ENGINE_NOT_CONNECTED` reason codes.
- Regression tests cover the generic QR REVIEW case, unsupported QR payload, private URL rejection and injected SafeLink analyzer failure.
- Android CI on the updated branch has passed JavaScript syntax validation, backend/API integration validation, Android Node regression tests, EXIF parser tests and local C2PA adapter tests. The latest full APK build is still running at the time this note was authored: https://github.com/ashrafhanfy1988-svg/virifixo/actions/runs/53290544094.
- No production release, merge or physical-device install was performed.


## Report and C2PA trust hardening — 2 January 2027
- C2PA summarization now distinguishes a missing/empty manifest store as `NO_EMBEDDED_MANIFEST_FOUND`, instead of implying that a manifest exists but is unverified.
- Explicit signer credential failure codes now take precedence over a contradictory SDK summary state of `Trusted`; a reported `signingCredential.untrusted`, `.expired`, or `.revoked` cannot be shown as trusted.
- The end-user publisher section now says public Facebook page/profile and public contact phone were **not looked up in this check**, instead of suggesting that a lookup returned no result. This avoids implying unperformed external searches.
- Added regression coverage for empty C2PA stores, contradictory trusted-state / signer-failure output, and unqueried public-source fields.
- Latest Android CI run for commit `8eb761edbe25b97590247d157eae5d8fe42c48c9`: JavaScript syntax, backend/API integration, Android URL parser tests, JPEG EXIF tests, and C2PA adapter tests all completed successfully. The debug APK build is still running: https://github.com/ashrafhanfy1988-svg/virifixo/actions/runs/53290952233.
- A preceding build of version 1.2.3 / versionCode 6 completed successfully on commit `4e3bd4291bca03f1e896d750e07008be32b370a5`; the CI package-identity check and persistent signer match succeeded. Its APK SHA-256 was independently confirmed after downloading the CI artifact: `42f62c5ce5d97d49b68e619d1d8da07aa3f342c0030952b85a224483fc34867`. That artifact predates the C2PA trust-classification and publisher-wording fixes and is not being treated as the latest install candidate.
- The updated artifact must complete its own build, package, signer, and checksum checks before being offered for device installation. Physical-device testing remains outstanding.


## Latest Android build after SafeLink fail-closed change — 2 January 2027
- SafeLink registry verdict mapping now returns `INCONCLUSIVE` for unrecognized engine verdicts; only the explicit `NO_OBVIOUS_FLAGS` analyzer verdict maps to the limited clean-looking status.
- Added regression tests for unknown verdicts and explicit no-obvious-flags verdicts.
- Android CI run https://github.com/ashrafhanfy1988-svg/virifixo/actions/runs/53291162512 completed successfully for code commit `e6466471e86c91048a95885309fe52f1ca16dd4d`. JavaScript syntax, backend/API integration, Android URL parser tests, JPEG EXIF tests, C2PA tests, Gradle build, APK identity, signing and artifact upload all succeeded.
- Latest APK package: `com.virifixo.mobile.safetytest`, versionCode `6`, versionName `1.2.3`.
- Latest APK size: `8,649,865` bytes; SHA-256: `485a8ce1e83749b57992ace6b651518673f053920b6f7c3df6e4830ae75f5aa4`.
- The APK contains the C2PA SDK, worker and WASM, C2PA integration, QR decoder, verification registry and DEX. CI confirmed the APK signer matches the persistent keystore certificate.
- Artifact was downloaded from CI and its SHA-256 independently recomputed. It is available for the next controlled Samsung Galaxy A16 installation test; no device install or production release was performed.


## C2PA absence wording hardening — 2 January 2027
- The report now distinguishes an absent **embedded** C2PA manifest from a claim that no remote manifest exists. Remote manifest fetching remains disabled for privacy.
- The status is `NO_EMBEDDED_MANIFEST_FOUND`; the user-facing explanation explicitly says remote manifest fetching was disabled and that absence of embedded provenance does not prove authenticity or absence of AI.
- Added regression coverage for this distinction.


## Local audio preview and report — 2 January 2027
- The local media picker now accepts audio files in addition to images and videos.
- Android prepares a local audio player, calculates the same bounded local SHA-256 fingerprint where available, and creates an audio-specific report.
- The audio report explicitly states that AI-generated speech / voice cloning, audio edits or splicing, antivirus scanning, speaker identity and audio authenticity were not tested or established.
- Audio is excluded from the current C2PA engine; the C2PA reader continues to run only for supported image/video inputs. No audio file is uploaded.
- The first-result summary now marks the audio category as NOT ANALYZED and AI audio as NOT VERIFIED, and hides the visual-only category for an audio-only check.
- This is a preview/reporting capability only, not an audio detection engine. Device codec playback, large-file behavior, report isolation and PDF output remain to be tested on the Samsung Galaxy A16.


## C2PA report evidence enrichment — 2 January 2027
- The local C2PA report now includes a separate check-completion timestamp.
- When an active manifest is present, bounded embedded evidence is exposed: active manifest ID, manifest title, claim generator, signature algorithm/issuer/time, and up to eight C2PA action claims. Each is labelled as embedded metadata or an embedded claim; signer identity and action claims are not described as independently verified facts.
- Report and PDF fields use text nodes / escaped report text, with explicit length caps on untrusted embedded strings.
- An absent local manifest is now labelled `NO_EMBEDDED_MANIFEST_FOUND`; the report explicitly says remote manifest fetching was disabled. It does not claim that no remote manifest exists or that the media is original.
- C2PA extraction tests cover active manifest evidence, truncation, action-claim bounds, signer trust failure precedence, legacy `validation_status` shape, timestamp and PDF escaping.


## Latest Android 1.2.3 build after audio / C2PA report changes — 2 January 2027
- CI run https://github.com/ashrafhanfy1988-svg/virifixo/actions/runs/53293791833 completed successfully for code commit `022ef637f9a2ee23236050c8c9d36cc4ceea0391`.
- JavaScript syntax, backend/API integration, Android URL parser tests, JPEG EXIF parser, C2PA provenance adapter, Gradle build, APK identity, signing, checksum and artifact upload all passed.
- The Android `npm test` suite passed **136/136 tests**; the dedicated C2PA adapter suite passed **21/21 tests**; the separate JPEG EXIF parser test step also passed.
- APK identity: `com.virifixo.mobile.safetytest`, versionName `1.2.3`, versionCode `6`.
- APK size: `8,652,125` bytes.
- APK SHA-256 independently recomputed after downloading the CI artifact: `39f294bea95aabda947908ca7d7ccc54fcfb3bb757f956192d57b6d83882f47f`.
- Built APK signer certificate SHA-256 `01efc3a7426f361c7c1e880d26beb98e22e77f627e4e7c05b792c0834c5823d1` matches the configured persistent keystore alias certificate.
- The artifact is an internal debug APK. It has not been installed or tested on the Samsung Galaxy A16. No release deployment or merge was performed.


## APK contents inspected after artifact download — 2 January 2027
- The downloaded APK archive contains `assets/public/app.js`, `index.html`, `c2pa-provenance.js`, bundled `c2pa-web.js`, local C2PA WebAssembly (`c2pa_bg.wasm`, 9,331,911 uncompressed bytes), local C2PA worker, bundled `jsQR.js`, and their license files.
- Extracted `app.js` and `index.html` contain the local audio picker and explicit audio / synthetic speech NOT TESTED report strings, plus `NO_EMBEDDED_MANIFEST_FOUND`.
- This is an artifact-content inspection only. It does not replace installation, codec playback, UI, or report acceptance on the physical Samsung device.


## Headless Chromium acceptance of APK web assets — 2 January 2027
- Extracted the exact `assets/public/` files from the signed 1.2.3 APK and exercised the Android WebView UI in headless Chromium at a 390 × 844 mobile viewport. Local script files were loaded from the extracted APK; no external service was contacted.
- Verified: page loads with no console or uncaught JavaScript errors; English LTR and Arabic RTL language toggles work; selecting a local WAV creates a `blob:` audio preview; Analyze opens the unified report; audio category is NOT ANALYZED, AI category NOT VERIFIED, malware NOT SCANNED, source NOT IDENTIFIED, and C2PA is not invoked for audio.
- Report details explicitly list AI speech / voice cloning NOT TESTED, audio editing / splicing NOT TESTED, malware scan NOT PERFORMED, speaker identity / authenticity NOT ESTABLISHED, and SHA-256 scope/status.
- No non-local network requests were observed during audio selection and analysis. C2PA was not called for the audio file.
- The test used an `about:blank` harness, which is not a secure origin; Web Crypto was unavailable, so the report correctly showed SHA-256 NOT CALCULATED. Real Capacitor WebView secure-origin hashing and codec playback remain to be confirmed on the physical Samsung Galaxy A16.
- Native Android share/save/print bridge and actual PDF output were not exercised by this browser harness. Physical-device acceptance remains outstanding.


## Latest Android CI regression run — 2 January 2027
- Run: https://github.com/ashrafhanfy1988-svg/virifixo/actions/runs/53295383182
- Tested code commit: `1334344538c7107565e6cfe95bd01275268cabc3`
- Android `npm test`: **136 passed, 0 failed**.
- JavaScript syntax, backend/API integration, Android URL parser regression, JPEG EXIF parser, C2PA adapter, SDK setup, Gradle APK build, package identity, checksum, persistent signer match and artifact upload all succeeded.
