# VIRIFIXO — YouTube Integration Readiness Plan

**Status:** Proposed technical design only. This document does not claim that YouTube has approved an integration, and it does not authorize changes to the public release.

## 1. Objective

Prepare VIRIFIXO so that, if YouTube or Google provides written authorization and an approved technical integration path, a user can open a VIRIFIXO verification experience from a YouTube video and receive a clearly attributed, evidence-based report.

The initial integration should reuse the existing VIRIFIXO verification service wherever possible. It must not depend on scraping YouTube pages, injecting unauthorized code into YouTube, or implying Google/YouTube endorsement.

## 2. Current capabilities to reuse

The current public demonstration and review branches document these capabilities:

- Public YouTube video or channel metadata lookup through the VIRIFIXO backend and YouTube Data API v3.
- Current API endpoint: `POST /api/verify`.
- Current request shape: `{"type":"video"|"channel","url":"https://www.youtube.com/..."}`.
- API credentials remain server-side; the browser must never receive the API key.
- Local image EXIF inspection and local video preview/frame sampling run in the browser; selected local media files are not sent to the backend by the current workflow.
- Reports describe returned metadata and technical observations as indicators, not conclusive proof of authenticity.

These are the reuse baseline, not a claim that a YouTube-native integration already exists.

## 3. Integration model — approval-gated

The preferred model is a YouTube-authorized first-party entry point (for example, a YouTube-approved button, menu item, or partner surface) that opens the VIRIFIXO verification experience for the selected public video.

The integration must be selected jointly with YouTube after it identifies the permitted surface, supported invocation method, branding requirements, origin/security requirements, and any additional API or review requirements.

Until written authorization and technical specifications are received:

- Do not inject scripts into YouTube pages or modify YouTube's DOM.
- Do not scrape YouTube pages or rely on undocumented/private interfaces.
- Do not display YouTube branding in a way that implies endorsement or partnership.
- Do not represent the conceptual mockup as an implemented feature.
- Do not add YouTube origins to production CORS or CSP allowlists speculatively.

## 4. Proposed user flow

1. The user selects the approved VIRIFIXO entry point on a YouTube video.
2. The approved integration passes the selected public video URL to a VIRIFIXO-controlled handoff.
3. VIRIFIXO validates the URL using the same strict YouTube host and video-ID rules as the existing API.
4. The user sees the verification purpose, privacy notice, and applicable terms, and provides any required consent.
5. The browser sends the validated URL to the existing verification API. The API key remains exclusively on the server.
6. VIRIFIXO displays a structured report containing only fields and observations permitted by the applicable YouTube policies and the approved integration.
7. The report clearly distinguishes YouTube API data from VIRIFIXO-generated observations and explains limitations.

The initial pilot should support one public video per request. Channel verification can remain a separate entry point until YouTube approves the scope.

## 5. Handoff interface to design after YouTube specifies the integration

The preferred internal boundary is a small, replaceable handoff adapter. It should normalize the platform-specific invocation into a single internal object:

- `sourcePlatform`: fixed value `youtube`.
- `resourceType`: initially `video`.
- `resourceUrl`: the selected public YouTube URL.
- `invocationId`: optional opaque correlation identifier; never a credential.
- `consentState`: established by the VIRIFIXO consent interface, not trusted from an external caller.

The adapter must not accept arbitrary API endpoints, arbitrary origins, credentials, or untrusted HTML. The exact transport (approved link, documented SDK, signed handoff, or another YouTube-authorized mechanism) remains undecided until YouTube supplies its requirements.

If a short-lived server-side handoff token is required, it must be opaque, single-use, time-limited, protected against replay, and stored without retaining unnecessary YouTube API response data. Do not place API keys or other secrets in URLs, browser storage, or messages.

## 6. Security and privacy requirements

- Keep the YouTube API key in the server-side secret store only.
- Validate HTTPS, exact YouTube hostnames, canonical video URL patterns, and video IDs server-side; do not trust a URL merely because it came from a YouTube surface.
- Keep CORS and Content Security Policy allowlists exact and environment-specific. Add an origin only after it is confirmed by YouTube and tested in isolated Staging.
- If cross-window messaging is part of an approved design, validate the exact `origin`, message schema, resource type, and URL; reject wildcard origins and malformed messages.
- Use short timeouts, bounded request bodies, rate limits, safe error messages, and security headers.
- Do not log API keys, full secret-bearing URLs, raw upstream error bodies, or unnecessary personal data.
- Keep consent and privacy disclosures visible at the point required by the approved flow.
- Preserve the current local-only processing boundary for user-selected image/video files unless a separate, explicit upload feature is designed, disclosed, approved, and tested.
- Review data retention and deletion against current YouTube Developer Policies before implementation; do not assume the existing retention behavior automatically covers a new integration.

## 7. Report design and policy boundaries

The report should use neutral labels such as:

- "YouTube information returned"
- "Source information"
- "Technical observations"
- "Potential manipulation indicators"
- "Unavailable or inconclusive"

Do not issue a definitive "Authentic" or "Fake" verdict solely from YouTube metadata, channel statistics, thumbnails, or EXIF fields. Do not create independent scores, rankings, or derived metrics from YouTube API Data unless YouTube has expressly approved the use in writing. Identify VIRIFIXO-generated analysis separately from YouTube API Data.

Any new report field, storage, export, sharing, or caching behavior must be checked against the current YouTube Developer Policies and documented before release.

## 8. Staged implementation plan

### Stage A — Compliance and specification intake
- Obtain written confirmation of the permitted YouTube integration surface and invocation mechanism.
- Confirm required branding, attribution, API project/client configuration, quota, privacy, and data-handling requirements.
- Resolve the disclosed Google Cloud project association in Google Cloud Console before making any final single-project compliance confirmation.

### Stage B — Isolated handoff prototype
- Implement the adapter behind a feature flag on a dedicated review branch.
- Use synthetic test payloads first; do not contact YouTube or production services from CI.
- Test malformed URLs, deceptive hosts, replay, expired tokens (if used), origin mismatch, missing consent, and duplicate requests.

### Stage C — Dedicated Staging validation
- Provision a separate Staging web/API environment; never repurpose the Production Render service.
- Use a separately approved Staging hostname and exact CORS/CSP allowlists.
- Add secrets only through the hosting provider's secret manager after explicit owner approval.
- Test one public video and one unavailable/private video using an authorized test setup.
- Capture browser network evidence to verify that no API key or local media bytes are sent from the browser.

### Stage D — YouTube pilot acceptance
- Demonstrate the approved entry point, handoff, consent, report, attribution, failure states, and privacy behavior to YouTube.
- Record the exact accepted scope and any restrictions.
- Keep the feature disabled for general users until written pilot authorization and owner release approval.

### Stage E — Controlled release
- Review all changes and test evidence.
- Confirm rollback steps and monitoring.
- Obtain explicit owner approval before merging to `main`, changing Production Render, or publishing GitHub Pages.

## 9. Current blockers — not yet completed

- YouTube has not yet approved or specified a YouTube-page integration surface.
- A dedicated hosted Staging environment and hostname are not yet evidenced.
- Live Staging browser/CORS/CSP validation and live YouTube API acceptance tests remain outstanding.
- The Google Cloud API Project association discrepancy must be independently verified in Google Cloud Console.
- No YouTube-native button, browser extension, signed handoff, or production integration is implemented by this design document.

## 10. Acceptance criteria for an integration-ready pilot

A pilot candidate is ready for YouTube evaluation only when:

1. YouTube's written integration requirements are documented.
2. The approved invocation mechanism is implemented without scraping or unauthorized page modification.
3. The selected video URL is validated on both client and server.
4. API credentials remain server-side.
5. Consent, privacy, attribution, and report limitations are clear.
6. CORS/CSP are restricted to confirmed origins.
7. Staging tests cover valid, invalid, unavailable, and failure scenarios.
8. Browser network evidence confirms no secret leakage and no unintended local media upload.
9. CI, dependency audit, and security regression tests pass.
10. The owner has reviewed and approved the final candidate before any production release.

---

**Governance note:** This plan is a forward-looking engineering specification. It is not evidence of YouTube approval, partnership, endorsement, or a currently available YouTube feature.
