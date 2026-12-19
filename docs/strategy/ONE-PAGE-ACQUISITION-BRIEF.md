# VIRIFIXO — Non-Confidential Strategic Overview
**Internal draft | 19 December 2026 | Not yet approved for external distribution**

## What it is
VIRIFIXO is an independent media-context and pre-open review concept. It brings together public YouTube video/channel metadata, local image/video metadata inspection, local URL and QR indicators, and a shareable evidence report so users or reviewers can understand what was checked, what was not checked, and what remains uncertain.

## The problem
People encounter videos and links with incomplete context. Platform metadata, file properties, provenance credentials, URL reputation, and human review each provide partial evidence. Users need a clear way to see those signals together without being told that a single check proves content is true, authentic, or safe.

## Product approach
- **Media context:** public YouTube metadata, source attribution, channel/video identifiers, and report timestamps.
- **Local inspection:** limited EXIF/container metadata and selected video-frame samples processed on the device.
- **Link and QR review:** local URL-text and QR payload indicators with explicit limitations.
- **Evidence reporting:** bilingual Arabic/English report that separates completed checks, warnings, not-checked items, and errors.
- **User control:** optional review before playback; the official YouTube player remains user-controlled and is not gated by a VIRIFIXO report.

## Current technical evidence
- Android preview build and automated CI workflow.
- Android WebView hardening: strict local-script CSP, HTTPS-only API connection, no mixed content, and YouTube-only embedded frames.
- A consent-gated Google Web Risk URL lookup adapter is under separate backend evaluation; it is disabled without a server key and is not yet connected to the Android UI.
- Public YouTube metadata lookup through the existing VIRIFIXO backend.
- Local media/EXIF and QR/SafeLink prototype modules.
- Optional video report with copy/share/save behavior in the Android preview code.
- GitHub Actions tests and signed debug APK artifact available for internal inspection.

## Proposed partner integrations — not current features
- **C2PA / Content Credentials:** local manifest inspection using the official CAI browser SDK is the recommended direction, subject to CAI technical guidance, WebAssembly/worker packaging, trust-resource review, and device testing. No C2PA SDK is installed today.
- **OpenAI Content Provenance:** a possible additional provenance signal for supported asset types, subject to API availability, supported formats, privacy, and credentials. No OpenAI API integration is active.
- **Google Web Risk:** an optional consent-gated URL-reputation adapter exists in a separate draft backend branch, but it has no API key, no live provider calls, no Android consent UI, and is not deployed.

**Not yet demonstrated:** physical-device acceptance of the new report flow, live threat-intelligence integration, full antivirus scanning, account-compromise verification, C2PA credential validation, OpenAI provenance integration, general-purpose AI-media detection, enterprise customer deployment, independent security certification, or production-scale performance.

## Why a strategic partner may care
VIRIFIXO could become a lightweight evidence and user-context layer that complements existing platform, newsroom, provenance, and security products. It is designed to consume supported provider signals and present them with independent metadata and limitations—not replace established endpoint protection, platform moderation, or forensic experts.

Any transaction involving the YouTube-enabled client must transfer only VIRIFIXO-owned software and IP. YouTube API access, API data, and credentials are not being sold or sublicensed; a buyer must obtain and maintain its own compliant API project and review status under YouTube's published policies: https://developers.google.com/youtube/terms/developer-policies.

## Potential strategic paths
1. Full acquisition of the project and associated technology (preferred).
2. Strategic product partnership or integration.
3. Licensing or white-label deployment.
4. A limited technical evaluation or pilot before any broader transaction.

No company has expressed interest, and no partnership, endorsement, or acquisition discussion has occurred.

## Product and policy boundaries
VIRIFIXO is not currently an antivirus product and does not guarantee a phone, video, channel, or website is safe. It does not scan the YouTube video stream for malware. The current URL analysis is heuristic and local; no live domain reputation or antivirus provider is connected. The YouTube embedded player must remain accessible without completing a VIRIFIXO check.

## What is available for evaluation
- Public demo: [insert verified URL after final check]
- Repository: https://github.com/ashrafhanfy1988-svg/virifixo
- Technical architecture and test evidence: available after the appropriate discussion.
- Contact: [founder-approved email]

## Next milestones before external circulation
1. Complete side-by-side Android phone acceptance testing.
2. Integrate and evaluate a legitimate commercial URL-reputation provider only after terms/privacy/cost approval.
3. Complete privacy, security, dependency, and API-policy review.
4. Prepare a reproducible demo and test report.
5. Verify ownership, third-party licenses, and transaction scope.

**Transaction preference:** full acquisition, with strategic partnership or licensing considered if commercially preferable.
