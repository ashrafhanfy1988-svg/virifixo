# VIRIFIXO side-by-side Android safety test

- Test-only package ID: `com.virifixo.mobile.safetytest`.
- App label: `VIRIFIXO Safety Test`.
- This package differs from the existing `com.virifixo.mobile.apipreview` installation and can be installed alongside it.
- This branch is based on the latest optional-review implementation in PR #63, including strict WebView CSP, no mixed content/cleartext traffic, local SafeLink/QR hardening, and optional shareable video reports.
- It is for physical-device acceptance testing only; do not merge into the product branch or distribute publicly.
- No production service, website, YouTube API review setting, or billing change is made.
- Verify package ID, signer, and SHA-256 before installation. Never uninstall or overwrite the working app to test this build.
- CI build and manifest/signature checks are not physical-device acceptance.

## Safe Windows installation helper

The PowerShell helper `mobile/INSTALL-SIDE-BY-SIDE-TEST.ps1` verifies the APK package ID, label, signer, one authorized device, and presence of the existing app before installing only the separate test package. It never uninstalls the existing app. The helper has not been executed on a Windows host in this session.

Save the APK as `%USERPROFILE%\Downloads\virifixo-android-safety-test.apk` and the helper in the same Downloads folder. Then run:
```powershell
Set-ExecutionPolicy -Scope Process Bypass
.\INSTALL-SIDE-BY-SIDE-TEST.ps1
```
