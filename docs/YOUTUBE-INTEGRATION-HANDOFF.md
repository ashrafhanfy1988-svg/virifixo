# VIRIFIXO — YouTube integration handoff (proposal)

## Purpose

Prepare a low-friction handoff from a YouTube-owned button or menu item to the independent VIRIFIXO verification workspace. This document describes a proposed integration contract only; it is not evidence of YouTube approval or an existing YouTube partnership.

## Proposed user journey

1. A user selects a YouTube-provided **Check with VIRIFIXO** entry.
2. YouTube opens the VIRIFIXO workspace and passes the current video URL as an encoded query parameter.
3. VIRIFIXO validates the supplied URL and pre-fills the Video URL field.
4. The user reviews the URL, accepts the displayed privacy/terms consent, and explicitly starts verification.
5. VIRIFIXO sends the public video URL to its own verification API and displays the available returned metadata/report.

The handoff does not auto-submit, does not bypass consent, and does not pass media bytes or API credentials.

## Proposed handoff URL contract

`https://<approved-virifixo-origin>/?video=<URL-encoded-YouTube-video-URL>#workspace`

Example shape (illustrative only):

`https://<approved-virifixo-origin>/?video=https%3A%2F%2Fwww.youtube.com%2Fwatch%3Fv%3DVIDEO_ID#workspace`

The final origin must be agreed with YouTube and selected for the approved deployment. Do not substitute an unapproved domain or imply that YouTube hosts VIRIFIXO.

## Button specification for YouTube review

- Label: **Check with VIRIFIXO**
- Supporting text: **Open an independent media-verification review**
- Action: Open the approved VIRIFIXO handoff URL in a new tab or approved YouTube surface.
- Context: Current public video URL only.
- User control: User initiates the verification after reviewing the prefilled link and consent notice.

## Current implementation boundary

The development branch implements URL handoff and prefill for supported YouTube video URLs. The existing verification action remains user-initiated. This is a VIRIFIXO-side prototype; it does not add a button to YouTube pages, modify YouTube UI, scrape YouTube pages, or establish any API/partner entitlement.

## Items requiring YouTube confirmation

- Whether YouTube permits this placement and which product surface may host the entry point.
- Approved launch mechanism, URL scheme, and allowed destination/origin.
- Branding, naming, disclosure, and user-consent requirements.
- Whether YouTube expects a web link, extension, embedded surface, or a formally approved integration.
- Any security review, privacy review, or additional API compliance requirements.

## Validation still required

- Automated tests for URL handoff and no-auto-submit behavior.
- Browser test with valid and invalid handoff URLs.
- End-to-end test against an approved staging API origin.
- YouTube-side review and written approval before any YouTube placement or public claim of integration.

No production deployment, YouTube page modification, or public-release change is authorized by this prototype.
