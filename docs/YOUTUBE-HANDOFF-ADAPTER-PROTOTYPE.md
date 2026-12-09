# YouTube Handoff Adapter — Review Prototype

**Branch:** `review/youtube-handoff-prototype`  
**Status:** Isolated code prototype; not connected to the public UI or deployed API.

## Purpose

Provide a small, testable boundary between a future YouTube-authorized invocation mechanism and VIRIFIXO's existing `POST /api/verify` request shape.

## Implemented in this branch

- `lib/youtube-handoff.js` validates a minimal handoff object.
- Only `sourcePlatform: "youtube"` and `resourceType: "video"` are accepted.
- HTTPS and exact YouTube hostnames are required.
- Standard watch, youtu.be, shorts, embed, and live URL forms are normalized to a canonical watch URL.
- Credentials, explicit ports, deceptive hosts, malformed IDs, duplicate video parameters, playlist URLs, and unsupported paths are rejected.
- The adapter returns only `{ type: "video", url: canonicalUrl }`, matching the existing verification endpoint's request contract.
- Caller-supplied consent is deliberately ignored. Any required consent must be collected in the VIRIFIXO-controlled interface immediately before the API request.

## Explicitly not implemented

- No YouTube page button, browser extension, DOM injection, scraping, iframe bridge, `postMessage` listener, OAuth flow, or external network request.
- No CORS/CSP allowlist changes.
- No new server route and no change to `/api/verify`.
- No Production or Staging deployment.
- No claim of YouTube authorization, endorsement, or partnership.

## Integration gate

Do not connect this adapter to a YouTube surface until YouTube supplies written approval and its documented integration requirements. At that point, implement only the approved invocation transport, validate its origin/signature/schema at the boundary, collect VIRIFIXO consent, and pass the normalized request to the existing API.

## Verification

The Node test suite covers supported URL forms, deceptive and insecure hosts, ambiguous/malformed URLs, unsupported resource types, minimal request shaping, and consent-boundary behavior. CI results must be checked on this branch before this prototype is described as test-passing.

## UI handoff layer added

The browser UI now accepts an optional `video` query parameter from a future approved launch surface. It validates HTTPS and exact YouTube hostnames, accepts standard watch, youtu.be, Shorts, embed, and live URL forms with an 11-character video ID, and normalizes the field to a canonical watch URL.

The URL is prefilled only. The user must still review it, accept the VIRIFIXO privacy/terms notice, and explicitly click Start Verification. The handoff code makes no network request and does not attempt to inject a button into YouTube.

Example contract shape:

`https://<approved-virifixo-origin>/?video=<URL-encoded-current-video-url>#workspace`

The approved origin and invocation method remain subject to YouTube's written authorization and technical instructions. This prototype does not itself provide YouTube-side placement.

## Interactive concept page

`public/youtube-integration-demo.html` is a self-contained, illustrative mockup of the proposed entry point. It uses a native GET form to pass the entered video URL to the VIRIFIXO workspace. It makes no network request of its own, uses a restrictive page CSP, and clearly states that it is not a YouTube feature or partnership. The destination workspace validates and pre-fills the URL; the user still has to consent and explicitly start the check.

This page is intended for internal demonstration and discussion with YouTube reviewers only. Its existence does not authorize placing the button on YouTube.
