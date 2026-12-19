# VIRIFIXO — Buyer / Partner Demonstration Script
**Internal rehearsal draft | 19 December 2026**

## Demo objective
Show the product's real, current workflow and evidence boundaries in 3–4 minutes. Do not claim antivirus protection, universal deepfake detection, or proof of authenticity.

## Before recording
- Use a clean Android test installation with package ID verified.
- Confirm the demo video is public and suitable for recording.
- Confirm the YouTube API review status and use only the currently approved app/API behavior.
- Record the APK version, package ID, signer fingerprint, and SHA-256.
- Use a test video with returned title, channel, channel ID, description, duration, and public statistics.
- Prepare one benign URL and one clearly suspicious test URL from a documented safe test corpus; do not visit malicious destinations.
- Do not show API keys, private account information, local private media, or personal notifications.

## 3–4 minute sequence

### 1. Introduce the product (20 seconds)
"VIRIFIXO is an independent media-context and evidence-review tool. It shows which checks are available and which are not. It is not an antivirus or a guarantee of authenticity."

### 2. YouTube context (45 seconds)
- Open the YouTube check screen.
- Paste a public video URL.
- Tap Check with VIRIFIXO.
- Show the returned title, channel, channel ID/link, video ID, description, duration, publication date, and available statistics.
- Point out the source attribution and timestamp.
- Explain that these are public metadata, not proof of the video's truth or the channel owner's real-world identity.

### 3. Optional pre-playback report (45 seconds)
- Show the partial review: URL-text indicators, public metadata, and explicit NOT CHECKED rows for antivirus/malware, account compromise, and AI-origin detection.
- Create the local report.
- Show copy/share/save actions.
- Explain that the report is optional and playback is not gated by it, consistent with YouTube API policy.

### 4. Official playback (30 seconds)
- Tap Play YouTube video.
- Show the official embedded YouTube player and preserve its controls, branding, and ads.
- Do not cover the player with overlays or alter playback behavior.
- Explain that VIRIFIXO does not scan the hosted stream for malware.

### 5. Local SafeLink and QR review (45 seconds)
- Show a benign example and a suspicious-looking URL from the safe test corpus.
- Explain that this is local URL-text analysis only and does not contact the destination or perform DNS/reputation scanning.
- Decode a QR sample locally and show that the destination is not automatically opened.
- Show the limitations and privacy statements.

### 6. Local media inspection (35 seconds)
- Select a consented sample image/video.
- Show EXIF fields and the limited five-frame sample grid.
- Explain that the sample is local to the device and is not a forensic-grade or AI-origin verdict.

### 7. Close (20 seconds)
"VIRIFIXO is being prepared for technical evaluation. We are interested in a full acquisition or, alternatively, a product partnership or licensing discussion. We would welcome a focused evaluation with the appropriate product or trust team."

## Required proof after recording
- Full unedited recording, plus a short edited version only if clearly labelled.
- Device model and Android version.
- APK version, package ID, signer, and SHA-256.
- Test video ID and date of metadata retrieval.
- Test cases and actual pass/fail results.
- Screenshots of Arabic and English report screens.
- A list of all claims shown and the evidence supporting each claim.

## Stop conditions
Do not record or distribute the demo if:
- The YouTube API review is unresolved and the recording would imply approval.
- The installed app package or signer is uncertain.
- The report button or report contents do not work on the actual phone.
- The UI implies that a phone/video is virus-free, that an account is hacked, or that AI origin has been conclusively determined without evidence.
- The player is gated behind the report or an extra confirmation dialog.
