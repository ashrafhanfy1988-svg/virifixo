# VIRIFIXO — Validation Snapshot (31 December 2026)

**Status:** Internal acquisition-preparation evidence. Not sent to YouTube, Meta, Google, OpenAI, or any other prospective buyer. No endorsement, partnership, API approval, or acquisition interest is implied.

## Executive status

The Android candidate **1.2.2 (versionCode 5)** has passed its automated test suite and a GitHub Actions debug build. It has **not** yet passed installation and regression testing on the Samsung Galaxy A16. It remains an isolated draft pull request; it is not merged into `main`, not a public Play Store release, and not a production deployment.

The current buyer-safe position is:

> VIRIFIXO is an independent verification prototype that combines public YouTube metadata retrieval, local media inspection, local URL-text indicators, QR payload review, and a unified evidence report. It is designed to complement platform safety systems. It does not currently provide validated AI/deepfake detection, antivirus scanning, external URL reputation, or official YouTube/Meta integration.

## 1. Verified automated evidence

| Item | Evidence | Result | Boundary |
|---|---|---|---|
| Android candidate | [Draft PR #139](https://github.com/ashrafhanfy1988-svg/virifixo/pull/139) | Open, draft, not merged | Isolated candidate only |
| CI run | [GitHub Actions run #52935776960](https://github.com/ashrafhanfy1988-svg/virifixo/actions/runs/52935776960) | Success | Cloud build/test evidence, not phone acceptance |
| Automated tests | `npm test --prefix mobile` | 81 passed, 0 failed, 0 skipped | Node-based regression tests |
| EXIF parser tests | Same CI run | Passed | Parser test evidence only |
| Android Gradle build | Same CI run | BUILD SUCCESSFUL | Debug APK, not Play release |
| Package identity | `com.virifixo.mobile.safetytest` | Verified | Separate safety-test package |
| Android version | `1.2.2`, versionCode `5` | Verified by `aapt` | Candidate build identity |
| APK size | 4,887,285 bytes | Under 8 MiB target | Compact-build check |
| APK SHA-256 | `59361750989f6c53f1dc382881b097cc22e98dd17ae1ac82022a9faa6badd54e` | Recorded by CI | Identifies this exact APK |
| Signing certificate SHA-256 | `01efc3a7426f361c7c1e880d26beb98e22e77f627e4e7c05b792c0834c5823d1` | CI verified against persistent VIRIFIXO upload certificate | Does not replace a device update/install test |
| Artifact ZIP | [Internal workflow artifact](https://github.com/ashrafhanfy1988-svg/virifixo/actions/runs/52935776960) | Available until 7 January 2027 | Download from Actions run's Artifacts section |

The 81-test suite includes report-state accuracy, new-check clearing, SHA-256 behavior, SafeLink local URL analysis, QR verdict precedence, QR privacy boundaries, Android share routing, and YouTube URL parsing. The CI log reports 81 passed and 0 failed.

## 2. What the candidate actually does

### YouTube metadata workflow
- Uses the existing server-side YouTube Data API workflow for public video/channel metadata.
- Public channel or publisher fields do not prove account ownership or original authorship.
- Metadata retrieval does not scan the video stream for malware or AI manipulation.

### Local media and evidence report
- Supports local file inspection and available metadata/EXIF reading.
- SHA-256 can identify the exact bytes hashed; it does not prove authenticity, safety, or provenance.
- The report distinguishes performed checks from unavailable or unperformed checks.
- No validated AI-generated/AI-manipulation detector or antivirus engine is included.

### SafeLink and QR Shield in Android candidate PR #139
- URL text is reviewed locally on the device.
- QR web URLs are combined with SafeLink local URL-text indicators.
- The candidate does not open URLs, follow redirects, expand shortened links, or send the URL to an external reputation provider.
- External reputation is explicitly labelled **NOT CONNECTED**.
- Findings are heuristic indicators requiring review; they are not proof that a website is malicious or safe.
- No DNS, certificate, page-content, malware, or antivirus scan is performed.

## 3. Separate work that must not be conflated

[Draft PR #137](https://github.com/ashrafhanfy1988-svg/virifixo/pull/137) proposes privacy-safe URL-path clues for Facebook and WhatsApp. These are explicitly unverified identifiers, not verified display names, identities, phone numbers, or original-uploader attribution. This PR is separate from PR #139 and is not included in the Code 5 candidate unless separately integrated and validated.

[Draft PR #138](https://github.com/ashrafhanfy1988-svg/virifixo/pull/138) contains additional QR/SafeLink failure-handling work and tests on a separate experimental branch. Do not treat its existence as proof that it is deployed.

## 4. Physical-device acceptance still required

The Samsung Galaxy A16 (Android 16 / SDK 36) installation and regression test remains **PENDING**. The cloud CI runner cannot access the owner's USB-connected phone.

Required device checks before presenting Code 5 as a tested Android prototype:

1. Confirm the APK filename, package ID, versionCode 5 and versionName 1.2.2.
2. Confirm installation/update behavior without removing the existing working installation or its data.
3. Test a benign HTTPS URL and synthetic warning examples in SafeLink.
4. Test QR pasted text and QR image decoding separately.
5. Confirm no QR/URL destination opens automatically and no URL is transmitted to an external reputation service.
6. Confirm the combined report reflects the latest check and does not retain stale results from another section.
7. Export/share/print the report and inspect the output.
8. Capture device model, Android version, test date, outcomes, and screenshots/logs with secrets and personal data excluded.

If installation requests uninstalling an existing app, stop and compare package identity and signing certificate first. Do not uninstall the existing working app merely to force an update.

## 5. Acquisition-facing positioning

The strongest defensible proposition is not "a better deepfake detector" or "a replacement antivirus." It is:

**An independent, evidence-oriented verification layer that organizes public source context, local media observations, URL/QR indicators, and transparent limitations into one report.**

Potential buyer value:
- A unified evidence report across different content types.
- Explicit separation of observations, warnings, and unknowns.
- A local-first URL/QR review workflow.
- A potential integration surface for platform-specific user experiences and internal review workflows.

All integration concepts remain proposals until separately implemented, tested, and approved by the relevant platform. No YouTube or Meta integration is currently claimed.

## 6. Remaining diligence before a buyer demonstration

- Complete physical-device testing for Code 5.
- Recheck the public demo and Render health immediately before any demonstration.
- Repeat a real YouTube video and channel metadata request and record sanitized outputs and timing.
- Capture a reproducible end-to-end report/PDF example for each demonstrated workflow.
- Complete dependency/license, secret-handling, privacy, and IP ownership/transferability reviews.
- Keep unmerged PRs and proposed capabilities visibly separated from the current public product.
- Obtain legal review of transaction documents and public terms before any commercial transfer.

## Change-control boundary

This snapshot is documentation on an isolated acquisition-preparation branch. It does not merge any product code, change `main`, deploy to Render or Cloudflare, modify YouTube API settings, contact a buyer, or incur paid-service charges.
