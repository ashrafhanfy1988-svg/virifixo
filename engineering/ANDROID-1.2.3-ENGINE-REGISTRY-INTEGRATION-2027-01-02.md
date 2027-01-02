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
