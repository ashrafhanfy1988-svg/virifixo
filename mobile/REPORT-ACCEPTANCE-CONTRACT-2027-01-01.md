# Report acceptance contract — 1 January 2027

This note records the intended Android report contract on the isolated report-review branch.

## First-view categories

The report's full evidence model contains seven independent categories:

1. Audio
2. Visual content
3. AI generation / manipulation
4. Malware
5. Link / phishing indicators
6. Hacker / account or device intrusion (explicitly NOT CHECKED; no hacker identity claim)
7. Public source / publisher details

Each report shows the categories relevant to the selected input rather than forcing unrelated checks into every report. For example, local image reports omit audio and link checks; local video reports omit link checks. Malware and hacker/account/device intrusion remain visible as explicit NOT SCANNED / NOT CHECKED states. YouTube and standalone URL/QR reports use the complete category set, with non-applicable categories identified as such.

An unperformed or unsupported check must remain neutral and display an explicit unknown / not checked state. It must never be converted to “safe”, “original”, or “verified”.

## Current capability boundaries

- YouTube: public platform metadata only; publisher metadata does not prove account ownership or original authorship.
- Local image/video: local preview, supported metadata and file fingerprint evidence only; no validated visual-authenticity or AI detector is connected.
- AI/deepfake: NOT VERIFIED when relevant; no validated AI-media detector ran.
- Malware: NOT SCANNED unless an antivirus engine actually ran.
- SafeLink / QR: limited local text and payload indicators; no automatic destination opening, external reputation query, DNS lookup, destination-page scan or antivirus result.
- Intrusion: NOT CHECKED; the app does not inspect devices, accounts, sessions or networks for compromise.
- Source: show only public metadata returned by the platform; do not imply verified identity.

## CI recheck — 1 January 2027

The latest completed PR workflow run #53168056468 passed against head commit `1dfd81844af310a22fb834505a6de179c2e33a57`.

- JavaScript syntax and backend/Android API integration validation passed.
- `npm test --prefix mobile`: 92 tests passed, 0 failed. This includes the Android report contract, website YouTube/image/video security summaries, website new-check isolation, image EXIF-failure fallback, and inline website JavaScript syntax.
- JPEG EXIF parser tests passed.
- `npm audit --audit-level=high` reported zero vulnerabilities.
- Android debug APK build, package identity check, checksum generation, persistent signing check and artifact upload passed.
- Candidate package: `com.virifixo.mobile.safetytest`.
- Candidate version: `1.2.3`, versionCode `6`.
- APK size: 4,895,491 bytes (under the 8 MB build budget).
- APK SHA-256: `6e0fc5c4d8f93f97c264cc04b4560631d9206556a71eae289ec99dae12465d30`.
- Signing certificate SHA-256: `01efc3a7426f361c7c1e880d26beb98e22e77f627e4e7c05b792c0834c5823d1`, matched the configured persistent upload certificate.
- Internal artifact: `virifixo-android-debug` (GitHub Actions artifact ID `18412987210`).

Workflow: https://github.com/ashrafhanfy1988-svg/virifixo/actions/runs/53168056468

## Website report work and preview

The isolated branch now adds the same explicit security-status approach to the website:

- YouTube reports lead with status cards for audio, visual content, AI/deepfake, viruses/malware, link/phishing, hacker/intrusion and public source.
- Local image reports show image, AI, malware, hacker, audio, link and source states; EXIF failure still produces a report and is not misreported as “no metadata”.
- Local video files now have a report action and a local-only metadata report, with audio/video/AI/malware/hacker/source limits clearly stated.
- Starting a YouTube check clears the old local-media report; selecting local media clears the old YouTube report; New Check clears both.

A separate free static preview was created for this branch and is live:
https://virifixo-report-preview-20270101.onrender.com

Render service: `srv-dcrtgknlot8c738chsvg`; deployed commit: `1dfd81844af310a22fb834505a6de179c2e33a57`. The existing desktop preview and production services were not changed.

## Remaining acceptance checks

CI and the live page fetch do not replace manual interaction testing. Before calling this candidate presentation-ready, review the website preview and the new 1.2.3 APK on the Samsung Galaxy A16, including Arabic/English labels, YouTube result display, image and video report creation, New Check isolation, and saving/reopening/printing the PDF report. Earlier device tests were performed on version 1.2.0 and do not by themselves certify this newer candidate.

## Change-control

This remains an isolated draft branch and draft PR. It does not authorize merging to `main`, production deployment, YouTube API changes, or external outreach.
