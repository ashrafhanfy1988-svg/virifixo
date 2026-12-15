# VIRIFIXO — Technical Review Brief for YouTube
**Prepared:** 15 December 2026  
**Purpose:** concise technical reference for a YouTube API reviewer or product-evaluation discussion.  
**Project status:** independent product; not affiliated with, endorsed by, or an official YouTube/Google product.

## 1. Product purpose
VIRIFIXO is an independent media-review prototype. Its current YouTube-facing workflow retrieves public channel or video metadata through the official YouTube Data API v3 and presents those fields as supporting context for a human review. It does not claim that metadata alone proves that a video, channel, image, or recording is authentic or manipulated.

## 2. YouTube API architecture
- The web client accepts a public YouTube channel or video URL.
- The backend validates the URL and requests the corresponding public resource through YouTube Data API v3.
- The API key is held server-side as the Render environment variable `YOUTUBE_API_KEY`; it must not be embedded in browser code or a mobile package.
- The implementation uses the official API rather than scraping YouTube pages.
- No YouTube sign-in, Google OAuth flow, or access to private account data is part of the described public-URL workflow.
- Responses can include public fields such as title, channel identity, video/channel identifiers, publication date, duration, and available public statistics. Fields may be absent or hidden by YouTube.

## 3. Media privacy boundary
- The web prototype's image/video inspection is designed to run locally in the user's browser; selected media is not intended to be uploaded by that workflow.
- Local inspection currently uses file properties/EXIF where supported and a limited set of sampled video frames. Metadata is incomplete and can be edited; sampled frames are not a forensic authenticity determination.
- The Android preparation prototype contains local media inspection. Its local-media page has source-level checks against common upload primitives, but runtime network-capture testing is still required before making a broad no-upload assurance about the complete APK.

## 4. Separate Android preparation track
- Android work is maintained in draft pull requests and is not merged into the public website or production API.
- A connected Android preview is being prepared separately; its build and URL/API/EXIF regression workflows have passed in the current draft track.
- A further draft adds local-media resource limits (accepted media types, a 100 MB file ceiling, decoded-pixel/dimension limits, and a 30-minute video ceiling); its Android debug-build workflow passed.
- These CI results prove that the tested source compiled and automated checks passed. They do not replace installation and functional testing on physical devices.
- No release-signed APK/AAB, Play Store publication, account system, subscriptions, payment collection, or production Android rollout is claimed as complete.

## 5. SafeLink and QR Shield — separate development work
- SafeLink is a URL-risk indicator prototype. Its checks are heuristic and advisory; it does not fetch destinations, follow redirects, inspect page content, or query a third-party reputation service in the current described flow.
- The SafeLink transmission path is designed to disclose the URL transfer and require affirmative user consent before sending a redacted URL to the analysis API.
- QR Shield is designed to decode supported image formats locally and display the decoded payload without automatically opening the destination.
- Draft regression suites for consent ordering, QR input bounds, and SafeLink/QR classification parity have passed. These are development branches, not a claim that the features are released in the public YouTube-review client or integrated into the Android app.
- Neither tool is an antivirus engine or a guarantee that a link is safe.

## 6. Data handling and interpretation
- Displayed platform metadata is a point-in-time response from YouTube Data API v3 and may change.
- Public statistics should not be treated as a permanent archive or a guarantee of channel/video legitimacy.
- VIRIFIXO should display clear source attribution and an explanatory limitation beside results.
- Any retention, deletion, cookie, or policy statement shown to a reviewer must be checked against the exact deployed version and current YouTube Developer Policies before the review meeting; this brief does not certify policy compliance.

## 7. What can be demonstrated today
1. Enter a public YouTube video or channel URL in the web workspace.
2. Show that the backend returns fields sourced from YouTube Data API v3.
3. Explain that the output is a set of indicators, not a verdict on authenticity.
4. Demonstrate local image/video inspection separately and explain its current format and sampling limits.
5. If asked about Android, show only the isolated draft build and clearly distinguish CI evidence from physical-device acceptance.
6. Describe SafeLink and QR Shield as separate prototypes under development, not as features already included in the reviewed YouTube workflow.

## 8. Explicit non-claims
VIRIFIXO does not claim YouTube/Google affiliation, endorsement, approval, privileged API access, private-account access, malware detection, guaranteed phishing detection, or definitive AI/manipulation detection. Proposed roadmap items must be labeled as planned until implemented and independently tested.

## 9. Reviewer evidence checklist
Before presenting this brief as a final current-state statement, attach or verify:
- The exact deployed web-client version and backend version.
- The active Google Cloud project/API key relationship and server-side key storage.
- A fresh successful public video and channel test, with timestamps and redacted identifiers as appropriate.
- The currently deployed privacy policy, terms, cookie behavior, and data-retention/deletion behavior.
- A current YouTube API compliance review of the actual deployed code and user flow.
- For Android: the exact APK build/run identifier, package/version, manifest review, secret scan, network-capture evidence, and physical-device test record.

**This document is a preparation brief, not an outreach message, a compliance certification, or evidence of YouTube approval. No email or submission is authorized by creating it.**
