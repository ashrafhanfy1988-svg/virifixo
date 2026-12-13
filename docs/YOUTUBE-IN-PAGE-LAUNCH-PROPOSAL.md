# VIRIFIXO — YouTube In-Page Launch Integration Proposal

**Status:** Partner-facing concept / technical proposal  
**Implementation status:** Not integrated with YouTube; no YouTube approval or partnership is implied.  
**Branch:** `feature/youtube-in-page-launch-concept`

## 1. Product concept

A YouTube viewer sees a **VIRIFIXO · Verify** action beside the video controls or in a YouTube-approved video actions menu. Selecting it opens a compact VIRIFIXO side panel without requiring the viewer to copy a URL or leave the watch page.

The panel receives a video reference through an approved, documented handoff and starts the VIRIFIXO review workflow only after the viewer selects **Run verification**.

## 2. What the viewer experience should look like

1. A small VIRIFIXO action is visible in a YouTube-approved location.
2. The viewer clicks **Verify**.
3. A side panel opens with the selected video's title/channel context and a clear consent/action step.
4. The viewer selects **Run verification**.
5. VIRIFIXO displays a structured report: source/platform metadata, available technical indicators, limitations, and confidence/coverage notes.
6. The panel links to a full report only if the viewer explicitly chooses to open it.

The included HTML file is a local UI prototype of this interaction. Its report is simulated and it does not fetch, inspect, or transmit a real YouTube video.

## 3. Integration paths (in preferred order)

### A. YouTube-owned / YouTube-approved first-party surface — preferred

YouTube provides or approves the placement and the launch contract. The surface can pass a short-lived video context token or canonical video ID to a VIRIFIXO endpoint. YouTube and VIRIFIXO would agree on permissions, branding, user disclosures, data handling, review requirements, and the supported UI surface.

This is the only path that should be described as an official button inside YouTube itself.

### B. Browser extension proof of concept — separate fallback

A separately installed extension could demonstrate a contextual action on the watch page, subject to browser-store review and YouTube's applicable terms and policies. It must be clearly identified as a third-party extension, request minimal permissions, avoid collecting page data beyond the selected video reference, and never imply YouTube endorsement.

This fallback is not a substitute for YouTube approval and should not be presented as an official YouTube feature.

### C. External companion launch — fallback only

A YouTube-approved link or action can launch VIRIFIXO with a canonical video reference. This is simpler but does not meet the desired fully in-page experience, so it is not the primary proposal.

## 4. Proposed handoff contract

The exact contract must be agreed with YouTube before implementation. A possible minimal request is:

- `video_id`: canonical YouTube video ID
- `context_token`: short-lived, signed, single-purpose token issued by the approved integration
- `locale`: optional UI locale
- `return_context`: optional allow-listed return destination

Do not accept arbitrary return URLs. Do not put API keys, user secrets, or long-lived credentials in browser URLs. Validate the token server-side, enforce expiry and replay protection, and keep the YouTube API key server-side.

## 5. Security, privacy, and policy guardrails

- No scraping, hidden page modification, or unauthorized use of YouTube branding.
- No claim that a YouTube button exists until YouTube has approved and deployed it.
- Do not send user credentials or private account data to VIRIFIXO.
- Request only the minimum video context needed for the selected review.
- Disclose what data is accessed, why, retention, and deletion/contact route before launch.
- Respect YouTube API Services policies, applicable developer policies, quotas, and review conditions.
- Do not retain or display YouTube API-derived statistics beyond permitted policy limits.
- Treat public metadata, EXIF, and platform indicators as clues, not proof of authenticity.
- Clearly separate measured findings, unavailable data, and inference.
- The report must not claim a video is authentic solely because no manipulation indicator was found.

## 6. Proposed API flow

```text
YouTube-approved action
        |
        | short-lived signed context
        v
VIRIFIXO launch endpoint
        |
        | validate signature, expiry, audience, replay
        v
VIRIFIXO review session
        |
        | viewer explicitly starts review
        v
YouTube Data API (server-side key) + permitted analysis
        |
        v
Evidence-limited report in side panel
```

The exact YouTube API fields and permitted retention/display behavior must be checked against the current approval scope before implementation.

## 7. Acceptance criteria before calling it ready

- Written confirmation of the approved YouTube integration surface and launch mechanism.
- Approved branding, placement, permissions, and user disclosures.
- Signed, short-lived handoff validated server-side; invalid, expired, and replayed tokens rejected.
- No API key or secret exposed in client code, HTML, URLs, or extension package.
- Explicit user action before a review begins.
- Clear states for unsupported, private, deleted, age-restricted, unavailable, and API-quota-limited videos.
- No false claim of authenticity; limitations and missing evidence are visible.
- Automated tests for token validation, origin/return-URL allow-list, authorization, rate limits, and error states.
- Staging tests completed without changing the current public site or production Render service.
- Separate YouTube policy/compliance review before any public release.

## 8. Current readiness boundary

The repository can prepare the UI concept, API contract, threat model, and staging tests. It cannot unilaterally add a button to YouTube's official website. No production changes, external outreach, YouTube API scope changes, or public claims of partnership are authorized by this proposal.

## 9. Files

- `docs/youtube-in-page-launch-demo.html` — interactive, local-only UI prototype with simulated results.
- `docs/YOUTUBE-IN-PAGE-LAUNCH-PROPOSAL.md` — product and integration proposal.
- `docs/YOUTUBE-LAUNCH-HANDOFF-CONTRACT.md` — proposed signed handoff, replay protection, privacy, and pre-implementation security test requirements. This contract is not an implemented API.
