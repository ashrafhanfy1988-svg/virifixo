# VIRIFIXO Pre-Playback Protection Gate — Engineering Plan

Status: planning specification only. No protection claim is implemented by this document.
Target: isolated Android development branch. Do not merge to main, deploy, or alter the public website/API or YouTube review posture.

## Product contract

VIRIFIXO must present a pre-playback assessment before offering the embedded YouTube player. The report must distinguish:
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
5. Only after the report, allow the user to open the YouTube embedded player. The user remains in control.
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
- Replace the current immediate playback affordance with a report-first flow.
- Show metadata results and explicit "not checked" rows for malware, account compromise, and AI-origin.
- Add accessible Arabic/English labels and status states.
- Keep playback disabled until the report is rendered; user can then choose to play.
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

- No video player is loaded automatically on URL submission.
- Every report names each check as PASS/WARNING/NOT CHECKED/ERROR.
- "Not checked" is never converted into "safe".
- No antivirus, hacking, or AI-detection claim appears unless the corresponding capability is implemented and tested.
- Metadata source and timestamp are visible.
- Arabic and English screens communicate the same limitations.
- Tests cover positive, negative, malformed, unavailable-provider, timeout, and stale-response cases.
- The public site, production API, Render/Cloudflare configuration, Google Cloud project, and YouTube review remain unchanged.

## Current baseline observed in the Android preview

- YouTube metadata is fetched through the VIRIFIXO backend using YouTube Data API.
- Playback is separately provided by the YouTube privacy-enhanced embedded player.
- SafeLink currently performs local URL-text heuristics only; its own UI states that reputation lookup, page scanning, redirect following, and antivirus are not connected.
- Local media tools read limited JPEG EXIF fields and sample five video frames; they are not forensic-grade or AI-origin detection.
- QR Shield performs local payload checks; it is not antivirus.
