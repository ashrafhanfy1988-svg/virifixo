# VIRIFIXO Website–Android Feature Parity Audit

**Status:** Engineering audit on the isolated Android preparation branch. This is a gap list, not a release claim.
**Compared:** Public website `main` (`public/index.html`) against Android `feat/preplay-protection-gate-plan` (`mobile/www/index.html`).
**Safety boundary:** Do not merge, deploy, change the public website/API, or alter YouTube review configuration as part of this audit.

## Shared capabilities already present in both interfaces

- Public YouTube video and channel lookup through the existing VIRIFIXO API / YouTube Data API v3.
- Public metadata display with source and limitation language.
- Local image/video selection and preview.
- Local five-frame video sampling.
- Local image metadata inspection (with different coverage; see gaps).
- English and Arabic interface content.
- The Android preview adds a pre-playback report, explicit not-checked disclosures, a playback gate, SafeLink local URL heuristics, QR Shield local payload checks, and the Digital Investigator presentation.

## Website capabilities that Android must not silently lose

1. **Image Verification Report:** the website builds a structured image report with a preview, fields, and report timestamp. It offers both print and Save as PDF actions. Android currently exposes local preview/EXIF output but has no equivalent structured image report or export action.
2. **YouTube Verification Report:** the website has a report area, report timestamp, a separate report-view action, and expiry handling for the report. Android currently renders metadata in its result panel and a pre-playback safety report, but does not yet demonstrate the same standalone report-view/expiry workflow.
3. **Image metadata coverage:** the website loads ExifReader 4.25.0 for image metadata; Android's in-app parser currently supports a deliberately limited set of JPEG EXIF fields. This is a real capability difference and must be disclosed or closed with tested parity. Do not imply equivalent EXIF coverage.
4. **Image report details:** preserve the website's distinction between raw metadata, derived report fields, preview, and report creation time. Do not replace these with a generic green/red status.
5. **Consent and privacy explanation:** the website has a policy-consent control associated with its YouTube check flow. Android currently explains that the submitted YouTube URL is sent to the VIRIFIXO server for public metadata lookup; verify equivalent informed notice and policy access before claiming full workflow parity.

## Android additions (not a replacement for website features)

- Pre-playback evidence report and explicit NOT CHECKED states for malware/virus scan, account compromise, and AI-origin detection.
- Playback remains a separate user action after the report.
- SafeLink local URL-text analysis and QR Shield local payload/image checks. These are heuristic/local checks, not connected antivirus, live reputation, DNS, redirect, or destination-page scanning.
- VIRIFIXO Digital Investigator is a visual guide only; evidence and testable checks determine report states.

## Work required before calling the app feature-parity ready

- [ ] Implement an Android Image Verification Report equivalent: selected image preview, supported metadata fields, explicit unsupported/unavailable fields, timestamp, and a clear report view.
- [ ] Add an Android print/share/export path only if supported safely by the target Android runtime; otherwise provide a readable on-screen report and document the limitation. Do not claim PDF export until tested on device.
- [ ] Implement or explicitly scope the website's YouTube report-view and expiry behavior in Android. Ensure no stale result is reused after URL/type changes, request failure, or timeout.
- [ ] Decide and document EXIF parity: either add a vetted, bundled local parser for the required formats/fields with regression tests, or clearly label Android's JPEG-only limited coverage. Do not silently claim parity with ExifReader.
- [ ] Verify policy/consent wording and links in both languages before any external URL or provider lookup. Keep the current metadata request disclosure visible.
- [ ] Compare the actual labels, source attribution, timestamp, empty/error states, and Arabic/English meaning—not only the presence of buttons.
- [ ] Add automated regression checks for all shared flows and explicit assertions for each intentional platform difference.
- [ ] Complete physical-device checks on the owner's Samsung Galaxy A16 for image report, video frames, Arabic/English layout, QR image handling, SafeLink, TalkBack, and screen-size behavior. Record these as owner device tests, not independent certification.

## Acceptance rule

VIRIFIXO may be described as feature-parity ready only after each website capability is either implemented and tested on Android or explicitly documented as a platform-specific limitation accepted for the evaluation build. Roadmap features and planned security providers must remain visibly marked as not yet available.

## Current conclusion

The Android preview already preserves the main YouTube lookup and local media-analysis journeys and adds useful protection-oriented context. It is **not yet a complete one-to-one replacement** for the public website: structured image reporting/export, YouTube report lifecycle parity, and EXIF coverage are the principal known gaps. Keep this work isolated from the public release and YouTube review.
