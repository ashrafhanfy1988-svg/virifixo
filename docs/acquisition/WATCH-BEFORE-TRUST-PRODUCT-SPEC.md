# VIRIFIXO — Watch Before You Trust
## Product requirements and acceptance plan

**Status:** Proposed product specification; not implemented or approved for public release.
**Purpose:** Define a pre-viewing decision workflow that can be evaluated independently by a platform or strategic acquirer.
**Product position:** VIRIFIXO is an independent verification aid. No YouTube, Google, Meta, OpenAI, or other company affiliation or endorsement is implied.

## 1. Product promise

Before opening a YouTube video, a user can submit its exact URL to VIRIFIXO, review available public information and evidence-based indicators, decide whether to watch it in an embedded YouTube player, decline playback, or submit a clearly attributed community report.

Suggested product line: **Watch Before You Trust — شاهد قبل أن تثق.**

The product must help users make a better-informed decision. It must not promise to determine the absolute truth of every video.

## 2. Primary user journey

1. **Identify the exact video.** Accept a YouTube URL or video ID. A title-only search may return multiple matches; require the user to select the exact result before analysis.
2. **Inspect public information.** Show the title, channel name and ID, video ID, publication date, description and public statistics when returned by the approved API. Show the source and time of retrieval. Do not infer private identity or expose non-public phone numbers or accounts.
3. **Review evidence and indicators.** Present separate sections for source/context, claim verification, media manipulation indicators, impersonation, and link/security indicators. Each finding must include its evidence, source, timestamp, and confidence/limitations.
4. **Make a viewing decision.** Offer:
   - **Watch in VIRIFIXO** — load the official YouTube embedded player only after the user chooses to watch.
   - **Do not watch** — leave playback stopped and let the user return to search/results.
   - **Report this video** — open a structured user-report form.
5. **Record a report carefully.** User-submitted descriptions are allegations or opinions until independently reviewed. Keep them separate from automated findings and do not automatically label a creator or video as dishonest.
6. **Show a clear final summary.** Distinguish confirmed public metadata, observed indicators, third-party fact-check evidence, user reports, and unavailable/unverified information.

## 3. Result language

Use calibrated, evidence-led states rather than a binary "true/false" badge:

- **No significant indicators found:** the checks performed did not identify a material concern. This is not proof of truth or safety.
- **More context needed:** evidence is incomplete or the claim cannot yet be checked.
- **Potentially misleading:** cite the specific contradiction, missing context, or reliable source that supports the concern.
- **Security warning:** identify the exact suspicious URL, redirect, impersonation, or other observed risk indicator. Do not imply that a video file itself contains a virus unless a real, qualified malware scan has been performed.
- **Possible AI-generated or altered media:** use only when a validated detector or provenance evidence supports the finding; show model limitations and false-positive risk.

Never mark a video "false", "hacker", "scam", or "AI-generated" solely because a user selected that report category, because metadata is unusual, or because an automated model score is high.

## 4. Structured report categories

Allow users to select one or more descriptions:
- Misleading context or potentially false claim
- Suspected impersonation
- Suspected scam or fraudulent solicitation
- Suspicious external link
- Possible AI-generated or materially altered media
- Harassment or other concern
- Other (free-text explanation)

Ask for a short explanation and optional supporting public source. Apply rate limits, duplicate handling, abuse review, and a clear correction/appeal process before displaying aggregate community signals. Do not publish personal contact details in reports.

## 5. Source and contact investigation

A separate **Digital Origin Investigator** panel may show:
- Public channel/account name, public profile URL, channel ID, and self-declared description.
- Social links explicitly published by the account or its official website.
- Public business contact information only when clearly published for professional contact and reliably linked to the account.
- Public WhatsApp Business or phone contact only when the account itself or a verified official business page publishes it.

For every field, show whether it is self-declared, independently corroborated, or unavailable, plus the source and retrieval time. Do not discover, infer, expose, or aggregate private phone numbers, private WhatsApp accounts, home addresses, or hidden identities. Do not claim that an account owns a contact method without evidence.

## 6. Playback and platform constraints

- Use the official YouTube embedded player and documented platform interfaces.
- Do not download, proxy, cache, or re-host YouTube video/audio.
- Do not bypass age, region, account, embedding, or other playback restrictions.
- Do not autoplay. Playback begins only after an explicit user action.
- If embedding is disabled or unavailable, explain why and offer the normal YouTube destination where permitted.
- Keep metadata retrieval and playback as separate, transparent actions.
- Confirm current YouTube API and embedded-player policy requirements before implementation or submission. This specification is not a claim of platform approval.

## 7. Security and privacy boundaries

- A YouTube video viewed through the official player is not the same as opening a downloaded executable. Do not frighten users with unsupported claims that ordinary video playback installs viruses.
- Focus security warnings on observed external links, redirects, impersonation, suspicious download prompts, and known reputation results when a properly licensed/reliable provider is integrated.
- Local image/video/QR inspection remains on-device unless the user is explicitly told otherwise and consents.
- Do not scan the user's whole phone, inspect other apps, or claim background antivirus protection unless those capabilities are separately built, permissioned, and tested.
- Minimize retained user reports and provide deletion/correction controls. Do not retain YouTube API data beyond applicable policy limits.
- Do not expose API keys, private user data, or report submitters' personal details.

## 8. Acceptance criteria before calling this feature implemented

### Identification and metadata
- Valid URL, short URL, video ID, malformed URL, unsupported URL, private/deleted video, and duplicate-title cases are handled.
- The selected result is unambiguously tied to one video ID.
- Every displayed field is traceable to a source and retrieval time; unavailable fields are explicitly marked.

### Evidence and classification
- A test set includes verified factual videos, satire, opinion, breaking news, edited clips with missing context, synthetic media, and inconclusive examples.
- Each classification is evaluated for false positives and false negatives; no accuracy claim is published without a documented test set and methodology.
- "Not checked" is distinct from "passed".
- User reports never silently become automated findings.

### Playback
- Player is not loaded before user consent.
- Playback works for an eligible embeddable video.
- Age/region/embedding restrictions fail gracefully.
- No video download, re-hosting, or autoplay occurs.

### Privacy and security
- Network inspection confirms only documented requests occur.
- Local files and QR payloads are not uploaded without explicit informed consent.
- Reports are validated, rate-limited, and protected from spam and personal-data exposure.
- No antivirus or malware-detection claim appears unless a real scanning integration has passed independent validation.

### Device and accessibility
- Test exact signed APK on supported Android versions, including Samsung Galaxy A16.
- Test Arabic and English, screen sizes, keyboard navigation, screen readers, and error states.
- Record exact APK hash, package ID, signer fingerprint, test device, OS, and pass/fail evidence.

## 9. Delivery stages

**Stage A — Product design:** finalize screens, wording, data map, privacy assessment, and platform-policy review.

**Stage B — Safe MVP:** exact video identification, public metadata, evidence/source panel, explicit embedded-player consent, and user report capture with moderation safeguards.

**Stage C — Evidence integrations:** reliable fact-check sources, provenance standards, impersonation signals, and validated AI-media analysis where available.

**Stage D — Security integrations:** licensed URL reputation and malware scanning providers, with transparent coverage and limitations. This is separate from the existing local SafeLink heuristic.

**Stage E — Evaluation:** automated regression suite, controlled media test set, physical-device acceptance, privacy/network review, and independent security review.

No stage is complete merely because a mockup or draft branch exists. Each must have reproducible tests and documented evidence.

## 10. Buyer-facing description

VIRIFIXO is being developed toward a pre-viewing trust workflow: users submit the exact video, inspect public source information and evidence-backed indicators, then choose whether to watch through the official embedded player or decline and report a concern. The intended value is to make verification part of the viewing decision while preserving transparency, user choice, platform compliance, and the distinction between evidence and allegation.

This is a proposed product direction. It must not be presented as a currently delivered capability until the acceptance criteria above are met.
