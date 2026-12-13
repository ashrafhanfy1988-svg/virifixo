# VIRIFIXO Android — Product and UX Specification

Status: design specification only; no production release or spending authorized.
Baseline reviewed: 2026-12-13.

## Product principles

1. A useful mobile verification workflow, not a remote-site shortcut.
2. Local-first media handling: selected image/video files stay on the device unless the user explicitly chooses a future feature that requires upload and is separately disclosed.
3. Evidence-led language: results are indicators, not a definitive authenticity verdict.
4. YouTube API credentials remain server-side. No scraping, downloading, or unsupported export of YouTube data.
5. The Android app and current public website remain separate release tracks.

## Proposed Android navigation

### 1. Home
- VIRIFIXO identity and short explanation of the independent product.
- Primary actions: Check YouTube, Analyze Local Media, Recent Reports (local device only).
- Account status and remaining monthly usage, only after the account service exists.
- Clear statement that VIRIFIXO is independent and not affiliated with or endorsed by YouTube or Google.

### 2. YouTube check
- One input field with a selector for Channel or Video.
- Validate HTTPS YouTube URLs before sending.
- Require acknowledgement of the YouTube-specific privacy notice and applicable terms.
- Call the existing VIRIFIXO API over HTTPS; show loading, quota, timeout, unavailable, and validation states.
- Display only fields returned by the server and permitted by current YouTube API policy.
- Do not add a YouTube download function, raw-data export, or a claim that metadata proves authenticity.

### 3. Local media analysis
- Native Android document picker for supported image and video types.
- Display the selected file name, type, and size before analysis.
- Image: local preview, dimensions, available EXIF fields, and an evidence note that metadata can be absent or altered.
- Video: local preview and five sample frames for human review, subject to device codec and memory limits.
- Use Android content URIs and temporary access grants; do not copy files into a public directory.
- No background upload, cloud backup, or remote AI analysis in the initial release.
- Release object references and temporary files when the user leaves the workflow.

### 4. Report
- Separate report types for YouTube metadata checks and local image/video analysis.
- Show creation time, source, fields actually inspected, and limitations.
- Save local-media reports on-device only if the user chooses Save.
- YouTube report retention/display must follow the applicable API policy and the current 30-day display limit already implemented in the web UI.
- Share/export actions must be reviewed against YouTube API data rules before being enabled for YouTube reports. Local-media report export can be considered separately.

### 5. Account and plan
- Explain Free and paid feature limits before account creation or payment.
- Show current plan, usage period, renewal date when available, and links to manage/cancel subscription.
- Restore purchases.
- Provide account deletion and a clear explanation of what is deleted and what must be retained for legal/accounting reasons.
- No paid action until the server confirms an active entitlement.

## Initial release scope

Must-have for a first meaningful Android test:
- Home and navigation.
- YouTube channel/video lookup through existing server endpoint.
- Local image preview and EXIF inspection.
- Local video preview and five-frame extraction.
- Evidence/limitations messaging.
- Privacy, terms, support, and account-deletion entry points.

Not in initial release:
- AI manipulation detection (roadmap only).
- Origin Tracker, TikTok, SafeLink, QR Shield, or other roadmap items unless independently implemented and tested.
- Uploading local media.
- Enterprise team administration.
- Paid subscriptions or live prices until billing and server verification are complete.

## Accessibility and reliability
- Support Arabic and English; follow device language with an in-app language setting.
- RTL layout must be tested, not assumed from the web page.
- Support Android system font scaling, TalkBack labels, keyboard navigation, and reduced motion.
- Handle offline state, Render cold starts, API timeouts, YouTube quota exhaustion, unsupported codecs, large files, and low-memory devices.
- Never interpret a missing field as evidence of manipulation.

## Acceptance checklist
- [ ] App launches without loading the public website.
- [ ] All core screens work on a physical Android device.
- [ ] YouTube API key is absent from APK/AAB and app resources.
- [ ] Local media analysis works in airplane mode after app installation.
- [ ] Network inspection confirms local media bytes are not sent to VIRIFIXO servers.
- [ ] Large video and unsupported codec failures are handled without a crash.
- [ ] Arabic and English flows are checked, including RTL.
- [ ] Privacy disclosures match actual data flows.
- [ ] Account deletion works end-to-end before accounts are enabled.
- [ ] Subscription access is denied unless server-side purchase verification succeeds.
- [ ] No Play production submission or public release without separate approval.
