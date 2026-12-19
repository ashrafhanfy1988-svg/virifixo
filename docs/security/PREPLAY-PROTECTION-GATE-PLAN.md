# VIRIFIXO Optional Pre-Playback Review — Engineering Plan

Status: planning specification only. No protection claim is implemented by this document.
Target: isolated Android development branch. Do not merge to main, deploy, or alter the public website/API or YouTube review posture.

## Product contract

VIRIFIXO should offer an optional pre-playback assessment before the embedded YouTube player. The report must distinguish. A valid YouTube video must remain playable without running or completing this optional report, and a warning must not disable the official player. The report must distinguish:
- checks actually performed,
- evidence returned by a named source,
- checks unavailable or not performed,
- uncertainty and limitations.

Never label a video "virus-free", "safe 100%", "hacked", "AI-generated", or "authentic" without evidence that supports that exact conclusion. A YouTube URL metadata lookup is not a malware scan, account-compromise check, or AI-generation detector.

## User flow

1. User enters a public YouTube video URL.
2. Validate the URL locally and normalize the exact video ID.
3. Run the available checks; show progress and per-check status.
4. Render a report with an overall result: "No known warning found in completed checks", "Warning — review before opening", or "Unable to complete checks".
5. The report is optional. The user may tap the Play button for any valid YouTube video without running or completing a report; the report is decision support, not an access gate.
6. Keep the raw URL and local media private unless a specific external reputation provider is explicitly configured and the user is told what is shared.

## Report sections

### A. Link and destination
- Strict HTTPS YouTube host/path validation.
- Reject credentials, unexpected ports, malformed IDs, and non-YouTube hosts.
- Explain that playback uses YouTube's embedded player.
- For external links found in descriptions/comments (only if later retrieved), never auto-open; inspect destinations separately.
- Reputation checks must use a documented provider, server-side credentials, timeouts, response provenance, and explicit privacy disclosure. Do not claim DNS, redirect, or page scanning unless actually implemented.

### B. Malware and device risk
- A video URL or ordinary video stream is not equivalent to an executable file scan.
- Do not claim antivirus scanning of YouTube's hosted media unless a real, legally permitted scanning pipeline exists.
- Protect the app itself: dependency/SBOM checks, signed builds, least Android permissions, secure network transport, input/resource limits, and timely dependency updates.
- If downloaded files are ever supported, quarantine and scan them through a separately reviewed file-scanning design; do not silently download media.

### C. Publisher and channel context
- Display only public YouTube metadata actually returned by YouTube Data API.
- Distinguish channel display name/ID from a verified real-world identity.
- Do not infer that a channel is hacked or controlled by a named person from public metadata alone.
- Any account-compromise warning requires authoritative evidence; otherwise mark "not verifiable from public metadata".

### D. Manipulation and AI-origin indicators
- Separate metadata/EXIF, frame-level visual indicators, provenance credentials/watermarks, and classifier output.
- Any AI classifier must disclose model/provider, tested media types, confidence calibration, known failure modes, and false-positive/false-negative risk.
- "No AI indicators detected" must not be presented as proof that content is human-made.
- Do not present roadmap items as available features.

## Phased implementation

### Phase 1 — Honest pre-playback report (local UI + existing API)
- Keep the official YouTube player available for a valid video URL; place the optional evidence report and Check with VIRIFIXO action before the player button in the screen layout.
- Show metadata results and explicit "not checked" rows for malware, account compromise, and AI-origin.
- Add accessible Arabic/English labels and status states.
- Never disable or delay playback because a report is missing, a provider is unavailable, or a warning is visible. The user decides whether to review the report before tapping Play.
- Add unit tests for state transitions, invalid URL, request timeout, stale response, and report completeness.

### Phase 2 — SafeLink reputation integration (separate service boundary)
- Select a reputable threat-intelligence provider only after reviewing API terms, data handling, cost, rate limits, and availability.
- Keep provider secrets on the backend, never in the APK.
- Send only the minimum URL data needed; disclose provider sharing.
- Return provider name, check time, cache age, categories, and an explicit "no match found" versus "not checked/error" distinction.
- Add fail-closed UI wording for unavailable checks; do not block all YouTube playback merely because a third-party service is down unless the product owner approves that policy.

### Phase 3 — Content integrity and AI-origin research
- Build a reproducible evaluation corpus with consented/publicly licensed samples and known ground truth.
- Test metadata inconsistencies, frame sampling limits, provenance signals, and classifier calibration.
- Report evidence and confidence with limitations; no binary guarantee.
- Keep heavy analysis server-side only if privacy, rights, compute cost, and retention are reviewed and approved.

### Phase 4 — Release security and independent verification
- Run dependency, static analysis, secret scanning, permission review, and signed-artifact verification.
- Compare APK signer fingerprints before any update to the owner's working phone apps.
- Obtain physical-device acceptance evidence for each supported Android version.
- No public release, paid service, or production changes without separate explicit approval.

## Acceptance criteria

- No video player is loaded automatically on URL submission; playback starts only when the user taps the YouTube player button.
- Every report names each check as PASS/WARNING/NOT CHECKED/ERROR.
- "Not checked" is never converted into "safe".
- No antivirus, hacking, or AI-detection claim appears unless the corresponding capability is implemented and tested.
- Metadata source and timestamp are visible.
- Arabic and English screens communicate the same limitations.
- Tests cover positive, negative, malformed, unavailable-provider, timeout, and stale-response cases.
- A valid video remains playable without a metadata check, report, extra confirmation dialog, or warning override.
- The report is optional, and warnings are visible without technically blocking playback.
- The public site, production API, Render/Cloudflare configuration, Google Cloud project, and YouTube review remain unchanged.

## Current baseline observed in the Android preview

- YouTube metadata is fetched through the VIRIFIXO backend using YouTube Data API.
- Playback is separately provided by the YouTube privacy-enhanced embedded player.
- SafeLink currently performs local URL-text heuristics only; its own UI states that reputation lookup, page scanning, redirect following, and antivirus are not connected.
- Local media tools read limited JPEG EXIF fields and sample five video frames; they are not forensic-grade or AI-origin detection.
- QR Shield performs local payload checks; it is not antivirus.


## Provider due diligence — 17 December 2026

No external threat-intelligence provider is connected or approved. The following official terms/pricing were reviewed before selecting an integration:

| Candidate | Scope and commercial boundary | Current decision |
|---|---|---|
| Google Safe Browsing API | Google documents the API as non-commercial only; commercial or revenue-generating products should use Web Risk. See https://developers.google.com/safe-browsing/reference/rpc and https://developers.google.com/safe-browsing/reference/Appropriate.Usage | Do not use for a future paid VIRIFIXO subscription unless Google grants a separate agreement. |
| Google Web Risk Lookup API | Google currently lists up to 100,000 URI lookup calls/month at no charge, then USD $0.50 per 1,000 calls. Other cloud resources, billing setup, quotas, and policy obligations still need review. See https://cloud.google.com/web-risk/pricing | Strong candidate for a commercial product evaluation, but do not enable billing, create credentials, or make requests without explicit owner approval. |
| URLhaus Community API | Free under fair-use principles; its documentation says company/commercial or for-profit use may require the paid enhanced commercial API. Requires an Auth-Key. It focuses on URLs directly distributing malware, not a universal phishing or antivirus verdict. See https://urlhaus.abuse.ch/api/ | Potential supplementary malware-URL feed only after written confirmation of permitted commercial use and coverage; not a stand-alone all-purpose scanner. |
| VirusTotal Public API | Explicitly prohibited for commercial products/services and business workflows; limited to 500 requests/day and 4/minute. A separate paid Private/Premium API supports commercial use under a separate agreement. See https://docs.virustotal.com/docs/api-overview and https://docs.virustotal.com/docs/difference-public-private | Do not use the public API in VIRIFIXO subscriptions or commercial deployments. Request a separate premium quote only if a real file/hash-scanning use case is validated. |

### Current provider recommendation

For a future commercial URL-reputation feature, evaluate Google Web Risk Lookup API first: its current published pricing includes up to 100,000 URI lookups per month at no charge, then USD $0.50 per 1,000 lookups above that tier. This is a URL reputation signal, not antivirus or file scanning. Do not create credentials, enable billing, send any URL, or activate a provider without separate explicit approval. Official pricing: https://cloud.google.com/web-risk/pricing. The Lookup API accepts one URL per request and returns matching threat types and cache expiration: https://docs.cloud.google.com/web-risk/docs/lookup-api.

### Integration safeguards

- Do not submit complete user URLs containing query strings, fragments, access tokens, or personal identifiers. Prefer a privacy-reviewed normalized host/domain lookup where the provider's API supports it.
- Disclose the provider, transmitted fields, purpose, retention, and limitations before any external lookup; obtain consent where required.
- A provider match is a provider-attributed indicator, not proof that a YouTube-hosted video file contains a virus or that a creator is a criminal.
- Require provider ID allowlisting, a valid fresh timestamp, bounded evidence, and a reviewed server-side response schema before the red warning can be enabled.
- No account creation, billing activation, key generation, paid plan, production configuration, or third-party data transfer is authorized by this research note.


## Owner clarification — required product experience (19 December 2026)

The owner clarified that the Android app must become the user's first stop before watching a YouTube video: users should open VIRIFIXO, inspect the video and its source, review a visible protection report, then deliberately start the official YouTube player inside VIRIFIXO. The current preview screen does not yet satisfy this requirement.

### Required video-review screen

After a successful video lookup, the screen must visibly present a structured video card before playback:
- thumbnail;
- full video title;
- channel display name and channel ID, with a clear link to the public channel where available;
- video ID and canonical YouTube URL;
- description, publication date, duration, and public statistics only when actually returned by the API;
- source attribution and retrieval timestamp;
- explicit unavailable labels for fields not returned. Never invent or infer missing values.

### Required report actions

Do not confuse these two user actions:

1. **Create / share my VIRIFIXO check report** — a local report generated from the exact checked video ID, metadata source/time, URL review result, and a table of checks marked COMPLETED, WARNING, NOT CHECKED, or ERROR. It must include the limitations (no connected antivirus, account-compromise verification, or AI-origin detector) and must not say the phone/video is virus-free. Provide a visible button and a share/save fallback supported by the Android WebView. The report must not silently upload anything.
2. **Report a concern about this video** — a separate user-submitted allegation form. Submissions must be labelled as user reports, not confirmed findings. Do not transmit/store reports until a backend endpoint, consent text, privacy/retention rules, moderation, abuse controls, and correction/appeal process are implemented and reviewed. Until then show a clear not-yet-available state rather than a fake submit button.

### Optional pre-playback review — no playback gate

- The embedded player remains unloaded until the user presses **Play YouTube video**.
- The Play button becomes available as soon as the input is a valid single-video YouTube URL; no API check or report is required.
- Changing the URL or video ID invalidates the previous report and any report export, but does not disable playback for a newly valid YouTube URL.
- A confirmed provider-attributed threat finding may display a prominent warning only when it passes the trusted-provider and evidence validation already defined in this plan. It must not disable or gate the official YouTube player. Heuristic URL flags are advisory and must never be styled as confirmed malware.
- If a provider is unavailable or not connected, state NOT CHECKED; do not imply protection coverage or disable playback.

### Product positioning and scope

VIRIFIXO is intended to be the pre-viewing gateway and in-app viewing companion, not a replacement for YouTube's content hosting, recommendation system, account service, or official player. Use YouTube's documented embedded player and API only; do not scrape, download, proxy, cache, or re-host videos. Support YouTube video links first. Other platforms and arbitrary external video URLs require separate legal, technical, and security review.

### Acceptance gate before the next phone build

- Video details card and report actions are visible in Arabic and English on the first result screen.
- Test with at least one public video where description/statistics are available and one where optional fields are absent.
- Verify report is tied to the exact video ID and cannot be reused after URL changes.
- Verify local report generation/share does not transmit metadata or media to a new endpoint.
- Verify no player network load occurs before explicit user action, but do not require any additional confirmation after the Play button is tapped.
- Verify playback works for a valid YouTube URL even if no check has been run, the report is incomplete, or a warning is visible; the user must tap the player button.
- Verify a user concern is never displayed as a confirmed security finding.
- Record the exact APK hash and signer before asking the owner to install; never overwrite the currently working phone app on a signing mismatch.
