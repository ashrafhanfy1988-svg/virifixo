# VIRIFIXO — User Needs and Verification Boundaries

## The user's primary task
A person pastes a YouTube video URL and wants a simple answer before watching:
**Is there a reason to avoid this content or its associated links, and what can VIRIFIXO actually verify?**

The report must be understandable without technical knowledge. It should lead with a concise result, then show the evidence and limitations.

## Required report categories

| User question | What the product should check | Honest result when unavailable |
|---|---|---|
| Is the video/link risky? | Inspect the submitted URL text for supported warning patterns; distinguish the YouTube URL from links in description/comments, which are separate inputs | Not verified |
| Does it contain a virus? | Only claim malware scanning if an actual scanning engine examines an actual file or destination under a documented scope | Not scanned / Not verified |
| Is it AI-generated? | Requires a validated AI-media detector that analyzes the actual media, not just title or public metadata | AI detection not available / Not verified |
| Are images/scenes composited or manipulated? | Requires actual image/video content analysis and a validated method; metadata alone is insufficient | Manipulation detection not available / Not verified |
| Is a hacker targeting me? | Review supplied links and observable indicators for phishing/social-engineering patterns; do not claim to identify a hacker from a video | No attacker identity verified |
| Who published it? | Retrieve available public YouTube channel/video metadata | Public publisher metadata only; ownership/authenticity not verified |

## YouTube-only behavior
When the input is only a YouTube URL:
- Retrieve supported public video/channel metadata.
- Identify the public channel name and publication date when returned by the API.
- State clearly that this is metadata retrieval, not a malware scan, AI detector, or authenticity check.
- Do not imply the user's phone, YouTube app, video stream, or external links were scanned.
- Offer separate checks for a URL found in the description/comment or a downloaded media file only if that workflow is implemented and clearly disclosed.

## Result language
Use three evidence-based states:
- **Warning:** a defined check actually found an indicator requiring attention.
- **No obvious flags in checks performed:** supported checks completed without a detected indicator. This is not a guarantee of safety.
- **Not verified / Not performed:** the relevant check was unavailable, unsupported, or not run.

Never convert a missing detector, failed request, absent metadata, or no-match into a green safe verdict.

## Current implementation boundary
Based on the reviewed source and draft pull requests:
- YouTube public metadata retrieval exists; it does not inspect the video stream.
- Local image/video inspection and metadata observations exist in the web workflow; these do not provide validated AI/deepfake detection.
- Android SafeLink uses local URL-text heuristics; it does not perform DNS, redirect, reputation, page-content, certificate, or malware scanning.
- QR Shield reviews supported decoded QR payloads; unsupported payloads must not be labelled as confirmed malware.
- SHA-256 identifies exact bytes; it does not prove authenticity, origin, or safety.
- No validated AI-generated/deepfake detector or antivirus engine is evidenced.
- No official YouTube, Meta, or TikTok integration is evidenced.
- Any draft branch feature must remain labelled preview/experimental until it is integrated, deployed where relevant, and tested on the target device.

## Acceptance criteria for a YouTube link check
1. The user can paste a valid YouTube URL and start one clear check.
2. The result is tied only to that latest check; old image/QR/link results do not leak into it.
3. The first screen gives a plain-language summary and the source/channel details actually returned.
4. The report explicitly says video safety, malware, AI generation, and image manipulation were not verified unless a real detector was run.
5. A failed API request is reported as a failed check, never as safe.
6. The report can be read in Arabic RTL and English LTR without mixed direction or duplicated summaries.
7. Any PDF/print output contains only the latest report and is checked on the target Samsung device before being advertised as verified.

## Privacy and safety
- Keep media inspection local wherever possible.
- Do not upload user media to third-party analysis services without prior explicit consent.
- Keep API secrets server-side.
- Do not automatically open QR destinations or submitted URLs.
- Show only public publisher information; do not infer or expose private contact details.
