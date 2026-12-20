# VIRIFIXO side-by-side Android safety test

- Test-only package ID: `com.virifixo.mobile.safetytest`.
- App label: `VIRIFIXO Safety Test`.
- This package differs from the existing `com.virifixo.mobile.apipreview` installation and can be installed alongside it.
- Based on the latest optional-report Android branch PR #63, including strict local-script CSP, HTTPS-only API connection, no mixed content, local SafeLink/QR hardening, and the optional shareable video report.
- The package is for physical-device acceptance testing only; do not merge it into the product branch or distribute publicly.
- No production service, website, YouTube API review setting, or billing change is made.

## Latest CI-verified side-by-side APK — 19 December 2026

- Workflow run: https://github.com/ashrafhanfy1988-svg/virifixo/actions/runs/50469491675
- Artifact ID: 17301993008; ZIP SHA-256: `71c352f2ea5bc6c54031fc4cbf80252a43da2196efa7a3e4c15f6aaf3450456d`; expires 26 December 2026.
- Package ID: `com.virifixo.mobile.safetytest`; label: `VIRIFIXO Safety Test`.
- APK SHA-256: `4e4013175132a3114d48a08b0b22cc0fb58a55f7dd603ec71ace92fb6005f946`.
- Signer certificate SHA-256: `01efc3a7426f361c7c1e880d26beb98e22e77f627e4e7c05b792c0834c5823d1`.
- CI passed 22 mobile tests, API integration assertions (including the full description/video URL/metadata timestamp in the summary report), EXIF tests, npm audit (0 reported vulnerabilities), Android build, package/label verification, persistent signer comparison, and artifact upload.
- APK contains the latest optional report and full video details, direct playback without a report, strict script CSP, and local SafeLink/QR heuristics.
- This is a debug/test APK. It has not yet been installed or physically tested on the Galaxy A16.
## Safe Windows installation helper

The PowerShell helper verifies exact APK SHA-256, package ID, app label, signer fingerprint, exactly one authorized Android device, and that the existing app is installed. It installs only the separate test package and compares the list of existing VIRIFIXO packages before and after. It never uninstalls the working app. The helper has not been executed on a Windows host in this session.

Save the APK as `%USERPROFILE%\Downloads\virifixo-android-safety-test.apk` and the helper in the same Downloads folder. Then run:
```powershell
Set-ExecutionPolicy -Scope Process Bypass
.\INSTALL-SIDE-BY-SIDE-TEST.ps1
```

The APK has not yet been installed or tested on the physical Galaxy A16. CI success is not physical-device acceptance.


See `mobile/PHONE-ACCEPTANCE-CHECKLIST.md` for the exact on-device test sequence and expected results.


## Report navigation fix — 19 December 2026

- Added a persistent bilingual **Report / التقرير** shortcut to the app header, visible from YouTube, Local Media, SafeLink, QR Shield, and other screens.
- The shortcut uses the existing report screen and current in-session result store; SafeLink and QR Shield results remain local and appear in their respective report sections after analysis.
- Added an automated regression assertion that the header shortcut targets the existing report screen and uses the shared screen-navigation handler.
- This is an isolated Android test-branch change. A fresh CI build and Samsung Galaxy A16 acceptance test are required before treating the updated APK as verified. Do not install it over the current test APK until its package/signing identity and checksum are checked.
