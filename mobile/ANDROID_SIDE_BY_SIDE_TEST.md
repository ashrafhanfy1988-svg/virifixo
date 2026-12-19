# VIRIFIXO side-by-side Android safety test

- Test-only package ID: `com.virifixo.mobile.safetytest`.
- App label: `VIRIFIXO Safety Test`.
- This package differs from the existing `com.virifixo.mobile.apipreview` installation and can be installed alongside it.
- Based on the latest optional-report Android branch PR #63, including strict local-script CSP, HTTPS-only API connection, no mixed content, local SafeLink/QR hardening, and the optional shareable video report.
- The package is for physical-device acceptance testing only; do not merge it into the product branch or distribute publicly.
- No production service, website, YouTube API review setting, or billing change is made.

## Latest CI-verified APK — 19 December 2026

**Rebuild required before device acceptance:** the QR Shield segmented-brand detection implementation and regression assertions were updated after the artifact below was built. A new CI run must pass and produce a matching artifact before installing it. Do not use the older artifact for final acceptance of the latest code.

- Workflow run: https://github.com/ashrafhanfy1988-svg/virifixo/actions/runs/50468387121
- Artifact ID: 17301519801; ZIP SHA-256: `cf46ea8c71f079a44837451fc420b2002b084ab1a9f5bd19ea41c133225c459c`; expires 26 December 2026.
- APK size: 4,786,957 bytes; package ID: `com.virifixo.mobile.safetytest`; label: `VIRIFIXO Safety Test`.
- APK SHA-256: `3c950ce3e9b5188f148322d88e3ad090795fc3b1f3fc4789927553c13d89ed72`.
- Signer certificate SHA-256: `01efc3a7426f361c7c1e880d26beb98e22e77f627e4e7c05b792c0834c5823d1`.
- CI passed 22 mobile tests, API integration assertions, EXIF tests, npm audit (0 vulnerabilities), Android build, package/label verification, signer comparison, and artifact upload.
- APK contents were inspected: strict script CSP, no inline script tag, local app.js, optional report button, and SafeLink/QR reserved-host rules.

## Safe Windows installation helper

The PowerShell helper verifies exact APK SHA-256, package ID, app label, signer fingerprint, exactly one authorized Android device, and that the existing app is installed. It installs only the separate test package and compares the list of existing VIRIFIXO packages before and after. It never uninstalls the working app. The helper has not been executed on a Windows host in this session.

Save the APK as `%USERPROFILE%\Downloads\virifixo-android-safety-test.apk` and the helper in the same Downloads folder. Then run:
```powershell
Set-ExecutionPolicy -Scope Process Bypass
.\INSTALL-SIDE-BY-SIDE-TEST.ps1
```

The APK has not yet been installed or tested on the physical Galaxy A16. CI success is not physical-device acceptance.


See `mobile/PHONE-ACCEPTANCE-CHECKLIST.md` for the exact on-device test sequence and expected results.
