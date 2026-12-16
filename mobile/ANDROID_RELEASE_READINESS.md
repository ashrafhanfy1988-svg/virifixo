# VIRIFIXO Android release-readiness and security validation

## Current scope

This document records what is and is not established by the current Android development branch. It is an internal engineering checklist, not a release approval.

- Keep this work on a feature branch and draft pull request.
- Do not merge, publish, deploy, change the public website, change the Render API, or alter YouTube API review configuration as part of this work.
- Preserve all currently installed VIRIFIXO apps on the user's phone.
- Do not describe VIRIFIXO as affiliated with, endorsed by, or approved by YouTube or Google.

## Evidence currently available

The latest recorded CI run for PR #57 is run #147 (16 December 2026), and completed successfully:
- The complete Android workflow job passed: bundled JavaScript validation, 15 API integration assertions, 18 Android security-tool regression tests, EXIF parser tests, native Android project generation, Gradle debug APK build, and artifact upload.
- The security regressions cover local-only SafeLink behavior, malformed and credential-bearing URL rejection, private/special IPv4 and IPv6 destinations (including alternate numeric forms and mapped IPv6), redirect indicators, query/fragment/Wi-Fi secret redaction, QR image type/size limits, bounded unique QR payloads, unsupported decoder handling, and bitmap cleanup on success and failure.
- Artifact ZIP: `virifixo-android-debug`; SHA-256: `86c587115e56b79186c0aa6c734b009179ff2530b52f333b064bd5b45d2265c6`; 4,401,458 bytes; artifact ID `16980123487`; expires after 7 days.
- Run #147 logs explicitly show all four persistent signing secrets were empty. The workflow warned that this APK uses a temporary GitHub runner debug key and may not update an existing installation.
- Run evidence: https://github.com/ashrafhanfy1988-svg/virifixo/actions/runs/49761388558
- This proves CI compilation and automated tests only; it does not prove physical-device behavior, stable signing, update compatibility, or Play release readiness.
- The local PKCS12 keystore already exists with alias `virifixo-debug`; do not generate a replacement. Repository secret values must be entered by the owner directly in GitHub Settings and must never be pasted into chat, commits, PRs, or logs.

These are CI results only. They do not establish real-device behavior, production readiness, Play policy compliance, malware protection, or update compatibility.

## SafeLink and QR Shield claims

SafeLink performs local URL-text heuristic analysis. It may flag suspicious patterns such as insecure HTTP, credential-bearing URLs, private/local destinations, redirect parameters, URL shorteners, and suspicious language. It does not fetch or reputation-check the destination.

QR Shield parses QR payloads locally and does not automatically open the resulting URL. QR image decoding depends on browser/device support and file validation.

Neither tool is a full antivirus, endpoint-protection product, malware scanner, phishing-reputation service, or guarantee of safety. UI copy and sales material must preserve these limitations.

## Required physical-device validation

Run only after a compatible, reproducibly signed test APK is available. Do not uninstall or overwrite any currently working app to make a test pass.

1. Confirm app identity: package/application ID, displayed app name, version name, version code, and signing-certificate SHA-256.
2. Record the installed versions and their signing-certificate fingerprints before attempting an update.
3. Confirm the candidate APK has the same application ID and compatible signing certificate.
4. Test installation/update on a separate test device or a backed-up test installation first.
5. Test SafeLink with a normal HTTPS URL, HTTP URL, shortened URL, suspicious-looking hostname, redirect parameter, malformed URL, and local/private destination.
6. Confirm SafeLink does not open the link and does not send the entered URL to any server.
7. Test QR Shield with benign text, HTTPS URL, suspicious-looking URL, malformed payload, and a QR image.
8. Confirm QR Shield does not automatically open links and reports unsupported image-decoding capability clearly.
9. Test airplane mode/offline behavior, app relaunch, orientation changes, and Arabic/English labels.
10. Record device model, Android version, app version, test date, expected result, actual result, and screenshots/logs with secrets and personal data removed.

## Signing and update safety

The recorded CI build used an ephemeral runner debug key because persistent signing secrets were absent. It is not a guaranteed update for existing installs.

A persistent debug keystore must be created and safeguarded by the repository owner. Never commit the keystore or passwords. Configure GitHub Actions secrets only through GitHub's secret UI. Do not paste secrets into chat, issues, pull requests, logs, or source code.

Before any update attempt, compare the candidate APK signing certificate with the installed app certificate. If they differ, Android will reject the update. Do not uninstall the installed app as a workaround unless the owner explicitly chooses that after a data backup and compatibility review.

A persistent debug key is for internal testing only; it is not a Play Store production signing strategy.

## Security roadmap (future work; not currently implemented)

- Optional reputation checks through a vetted threat-intelligence provider, with clear consent and URL-secret redaction.
- File hash identification and safe integration with reputable scanning services, with explicit privacy disclosures.
- Stronger QR parsing and validation, including malicious redirect and deceptive-domain cases.
- Secure update and release signing, dependency scanning, SBOM generation, and reproducible build evidence.
- Clear distinction between local heuristics, external reputation, and actual malware scanning.

Any external threat-intelligence or file-scanning service requires a privacy review, provider evaluation, cost approval, and explicit product design before integration.

## Release gate

Do not call the Android app release-ready until:
- persistent signing and package identity are documented;
- update compatibility is verified without risking the user's working apps;
- the physical-device test matrix is completed and evidence recorded;
- privacy, permissions, data handling, accessibility, and Play policy reviews are complete;
- the app's security claims accurately describe its actual capabilities.

## New CI evidence — 16 December 2026 (Run #157)

The latest PR #57 head (`2fea13da6c07f2247edad632dae8d5f1cb559b8c`) completed GitHub Actions run #157 successfully:
- Workflow run: https://github.com/ashrafhanfy1988-svg/virifixo/actions/runs/49777218725
- Automated Android security tests: 18 passed, 0 failed.
- Persistent debug signing configuration step succeeded. The CI log confirms the signing secrets were available and masked; no secret values were copied into source or documentation.
- Gradle completed `assembleDebug` with `BUILD SUCCESSFUL`.
- Artifact `virifixo-android-debug`, ID `16987099301`, size 4,402,079 bytes; ZIP SHA-256: `6ab05fbbb27ddda14775918f660e3e8110e62b7b1736baba2304fecaf94212d2`.
- Downloaded artifact ZIP was inspected and contained `app-debug.apk` (4,774,403 bytes). APK SHA-256: `2905f516e5b036a55e988ca44a8a0eeee60bab1d516d846fbc7b781367bd9e2e`.
- APK Signing Block v2 was parsed and a signer certificate was present; certificate SHA-256 fingerprint: `01efc3a7426f361c7c1e880d26beb98e22e77f627e4e7c05b792c0834c5823d1`.
- The certificate fingerprint is recorded as the candidate APK signer identity. It has not yet been independently compared with the fingerprint of the owner's local keystore or any app currently installed on the Galaxy A16. Do not install as an update until that comparison is made.
- A successful internal debug build is not a Google Play production signing setup, Play policy approval, or real-device test. The Android package ID in the Capacitor configuration remains `com.virifixo.mobile.apipreview`.

### APK manifest inspection (Run #157 artifact)
The downloaded APK's binary Android manifest was parsed independently:
- Application ID: `com.virifixo.mobile.apipreview`.
- Version name/code: `1.0` / `1`.
- minSdkVersion: 26; targetSdkVersion: 35; compileSdkVersion: 35.
- Declared platform permission: `android.permission.INTERNET`, required for the app's remote VIRIFIXO metadata API and YouTube-related network functionality.
- No camera, microphone, contacts, location, SMS, or broad external-storage permission was present in this APK manifest.
- Capacitor/AndroidX also declares its internal `DYNAMIC_RECEIVER_NOT_EXPORTED_PERMISSION`; this is not a user-granted sensitive runtime permission.
- The debug manifest has `debuggable=true` and `allowBackup=true` (framework default). These are debug-build properties; the release variant must explicitly review debuggability and backup/data-extraction policy before any public distribution. Do not treat this debug APK as a release build.
