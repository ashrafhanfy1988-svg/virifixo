# VIRIFIXO side-by-side Android safety test

- Test-only package ID: `com.virifixo.mobile.safetytest`.
- App label: `VIRIFIXO Safety Test`.
- This package differs from the existing `com.virifixo.mobile.apipreview` installation and can be installed alongside it.
- This branch carries the latest PR #63 optional pre-playback review code and APK package identity verification. It is for physical-device acceptance testing only; do not merge into the product branch or distribute publicly.
- No production service, website, YouTube API review setting, or billing change is made.
- Verify package ID, signer, and SHA-256 before installation. Never uninstall or overwrite the working app to test this build.
- CI success is not physical-device acceptance. Record actual phone test results separately.
