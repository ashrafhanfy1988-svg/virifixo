# VIRIFIXO — Proposed YouTube Integration
## Concept and technical review brief

**Document status:** Proposal for discussion only  
**Project:** VIRIFIXO, an independent media-verification project  
**Implementation status:** Prototype only; no YouTube-side integration is implemented or authorized.

## 1. Executive summary

VIRIFIXO proposes an optional, clearly labeled entry point that could allow a YouTube viewer to open an independent review workflow for the video they are viewing. The proposed handoff would pass the public video URL to VIRIFIXO, where the viewer can review the URL, read the applicable notices, provide consent, and explicitly start a check.

The potential objective is to make available source information and media-review indicators easier to access and understand. This may support user awareness, transparency, and trust; it is not a guarantee that a video is authentic, false, manipulated, or AI-generated.

VIRIFIXO is independent. This document does not imply that YouTube or Google has approved, endorsed, partnered with, or integrated VIRIFIXO.

## 2. Proposed experience

A possible user journey, subject entirely to YouTube's review and approval:

1. YouTube may choose whether to provide an approved entry point and where it may appear.
2. The viewer selects an action such as **“Check with VIRIFIXO”** (proposed wording only).
3. The approved mechanism opens the VIRIFIXO workspace and supplies the current public video URL.
4. VIRIFIXO validates the URL and pre-fills the video field. It does not automatically submit a request.
5. The viewer reviews the destination, privacy notice, and terms, then explicitly selects **Start Verification**.
6. VIRIFIXO requests the available public video metadata through its server-side YouTube Data API integration and displays the returned information with appropriate limitations.

YouTube must determine the permitted invocation mechanism, placement, wording, branding, destination, and any required user disclosures. A link-out or other mechanism may be more appropriate than an in-product button.

## 3. Handoff contract demonstrated by the prototype

The current review prototype demonstrates a narrow URL handoff, not a live YouTube integration.

Illustrative destination pattern:

`https://<approved-virifixo-origin>/?video=<URL-encoded-video-url>#workspace`

The receiving interface is designed to:
- accept HTTPS URLs only;
- allow only supported YouTube hostnames;
- recognize standard watch, youtu.be, Shorts, live, and embed URL forms;
- require a valid 11-character video ID;
- normalize the accepted URL to a canonical YouTube watch URL;
- pre-fill the field without starting a check or making a request.

The separate adapter module accepts only a minimal video handoff contract and maps it to the existing verification request shape: `{ type: "video", url: "<canonical URL>" }`. Caller-supplied consent is not trusted or accepted as proof of consent. Consent remains the responsibility of the VIRIFIXO-controlled interface.

No browser extension, YouTube DOM injection, scraping, iframe bridge, `postMessage` listener, OAuth flow, or YouTube-side code is included.

## 4. Current demonstrated capabilities

The current public demo and server code provide the following functions, subject to service configuration, API availability, quota, and applicable terms:

- A user can submit one YouTube video or channel URL to the VIRIFIXO server.
- The server uses YouTube Data API v3 to request available public metadata.
- For videos, the returned report can include fields such as title, channel, description, thumbnail, publication date, duration, and available statistics.
- For channels, the returned report can include channel title, description, thumbnail, publication date, and available public statistics.
- The interface supports local browser preview and analysis of selected image/video files, including available image EXIF metadata and sample video frames.

These results are supporting information only. They do not establish authorship, provenance, truthfulness, manipulation, or AI generation. A missing field or unavailable record is not proof of wrongdoing.

The current demo's local-file workflow is designed to preview and inspect the selected file in the browser rather than submit the file to the YouTube URL verification endpoint. The source-level tests cover this boundary; a fresh browser Network capture is still required before making a deployment-grade no-upload assurance.

## 5. Proposed future capabilities — not currently delivered

Potential future work, subject to feasibility, validation, licensing, data access, and separate approval:

- media provenance and earliest-known-public-appearance research;
- deeper image/video manipulation and synthetic-media indicators;
- cross-source and temporal comparison;
- structured, exportable reports with evidence references and confidence/limitations;
- organizational workflows, APIs, and review controls.

These are roadmap proposals, not current VIRIFIXO capabilities. Any future result should distinguish observed evidence, automated indicators, and human assessment, and should avoid presenting probabilistic findings as definitive conclusions.

## 6. Privacy, security, and user-control principles

The proposed integration should be designed around the following requirements, subject to YouTube's policies and a full technical review:

- **User-initiated only:** no automatic checks when a page loads or a video starts.
- **Explicit consent:** the user reviews VIRIFIXO's privacy notice and terms and explicitly starts the check.
- **Minimal handoff:** pass only the public video URL and the minimum context required for the approved workflow.
- **Server-side credentials:** never expose YouTube API credentials in browser code or in the handoff URL.
- **Strict validation:** validate scheme, hostname, URL structure, resource type, and any platform-provided signature or origin proof required by YouTube.
- **No unsupported access:** do not scrape YouTube pages, inject controls, bypass access controls, or use undocumented interfaces.
- **Data minimization and retention:** define what is logged, retained, shared, and deleted before any production integration.
- **Clear result limitations:** explain that public metadata is not proof of authenticity or falsity.
- **Safe failure:** show clear messages for unavailable, private, deleted, restricted, or quota-limited resources without implying a conclusion about the content.

The existing prototype does not yet implement YouTube-provided origin authentication, signed handoffs, a production retention policy for an integrated workflow, or a YouTube-approved transport. Those items require YouTube's technical requirements and a dedicated security review.

## 7. Approval and acceptance gates

No YouTube-side placement or live connection should occur until the relevant approvals and implementation requirements are confirmed in writing.

| Gate | Evidence required |
|---|---|
| Product and policy approval | Written confirmation of the permitted integration model, placement, wording, branding, and applicable policy conditions |
| Invocation contract | Documented parameters, allowed origins, authentication/signature requirements, and failure behavior |
| Privacy review | Approved notices, consent flow, data fields, retention, deletion, and any required disclosures |
| Security review | Threat model, URL/origin validation, credential handling, rate limits, logging controls, and abuse response |
| Technical validation | Staging tests, browser Network evidence, CORS/CSP review, API behavior, and negative tests |
| Operational readiness | Monitoring, incident response, support ownership, quota handling, and rollback plan |
| Release authorization | Separate written approval to merge and deploy after all required checks pass |

YouTube may decline the proposal, request changes, or specify a different approved mechanism. VIRIFIXO will follow the platform's written requirements rather than assume that this mockup determines the final design.

## 8. Prototype evidence and its limits

The review branch contains:
- a validated URL handoff in the VIRIFIXO browser interface;
- a minimal adapter that maps a validated video handoff to the existing verification request format;
- a standalone interactive concept page at `public/youtube-integration-demo.html`;
- automated tests for URL validation, handoff behavior, consent boundaries, and the concept page.

The latest recorded GitHub Actions run for the prototype reported **39 tests passed, 0 failed, 0 skipped**, and **0 production dependency vulnerabilities** in the audit performed by that run. This is automated source-test evidence only. It is not a live YouTube integration test, hosted Staging validation, browser Network proof, or YouTube approval. The CI run used an empty YouTube API key and did not make a live YouTube API or Render request.

The current review work remains in draft pull requests and has not been merged or deployed to the public release.

## 9. Proposed next discussion

If YouTube is interested, VIRIFIXO would welcome written guidance on:
1. whether an independent verification handoff is permitted;
2. which invocation mechanism and placement YouTube would consider acceptable;
3. the required branding, user disclosures, privacy/security controls, and technical contract;
4. the appropriate review and testing process before any release.

**VIRIFIXO is an independent project and is not an official YouTube or Google service.** YouTube and Google names and marks remain the property of their respective owners.
