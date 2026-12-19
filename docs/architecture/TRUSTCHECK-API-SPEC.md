# VIRIFIXO TrustCheck API — Evidence-First Contract

**Status:** Proposed architecture and acceptance specification. Not implemented or deployed.  
**Audience:** VIRIFIXO engineering, security review, and prospective technical evaluators.

## Purpose

Define a stable, provider-neutral contract for returning media and URL review evidence without turning incomplete checks into unsupported authenticity or safety claims.

The existing production API remains YouTube metadata lookup only. This specification does not change it.

## Proposed endpoints

### POST /api/trustcheck/report

Future authenticated endpoint for a report assembled from explicitly requested checks.

Initial JSON-only request shape:

~~~json
{
  "schemaVersion": "1.0",
  "subject": {
    "kind": "youtube_video",
    "url": "https://www.youtube.com/watch?v=VIDEO_ID"
  },
  "checks": ["platform_metadata", "local_metadata"],
  "consent": {
    "externalProviderChecks": false
  }
}
~~~

Do not accept raw file bytes through this endpoint in the first API iteration. Local media analysis should remain on-device. A separate upload flow, if ever required for provider-specific checks, needs its own explicit consent, privacy assessment, limits, and threat model.

### GET /api/trustcheck/report/:reportId

Only after authentication, authorization, tenant isolation, retention policy, and deletion behavior are designed and tested. Do not implement persistent report IDs before these controls exist.

## Normalized response

~~~json
{
  "schemaVersion": "1.0",
  "reportId": null,
  "createdAt": "2026-12-19T00:00:00Z",
  "subject": {
    "kind": "youtube_video",
    "canonicalReference": "https://www.youtube.com/watch?v=VIDEO_ID"
  },
  "overallAssessment": "INCOMPLETE_EVIDENCE",
  "checks": [
    {
      "id": "platform_metadata",
      "provider": "YouTube Data API v3",
      "status": "DETECTED",
      "observedAt": "2026-12-19T00:00:00Z",
      "evidence": {
        "videoId": "VIDEO_ID",
        "title": "Example title"
      },
      "limitations": [
        "Public metadata does not prove video authenticity."
      ]
    },
    {
      "id": "openai_content_provenance",
      "provider": "OpenAI Content Provenance API",
      "status": "NOT_CHECKED",
      "observedAt": null,
      "evidence": null,
      "limitations": [
        "No file was sent to an external provider."
      ]
    }
  ],
  "recommendation": "HUMAN_REVIEW"
}
~~~

The example is illustrative only; timestamps and media values must come from actual runtime results. Never manufacture evidence.

## Enumerations

### Check status
- DETECTED
- NOT_DETECTED
- NOT_PRESENT
- NOT_CHECKED
- UNSUPPORTED
- ERROR
- REVIEW

### Overall assessment
- INCOMPLETE_EVIDENCE
- EVIDENCE_REQUIRES_REVIEW
- NO_SUPPORTED_RISK_SIGNAL_IN_CHECKED_SOURCES
- CONFIRMED_PROVIDER_SIGNAL

These are evidence summaries, not statements that content is true/false or universally safe/unsafe.

## OpenAI provenance adapter

The adapter is optional and disabled by default. It may be enabled only after:
- documented API access and schema are verified;
- the user explicitly opts in to sending the selected supported file;
- server-side secret storage and log redaction are implemented;
- size/type validation and request timeouts are tested;
- provider errors and NOT_DETECTED semantics are preserved exactly;
- privacy/retention disclosures are updated and reviewed.

Supported OpenAI provenance signals documented at the time of this specification:
- Images: C2PA Content Credentials and SynthID.
- Audio: SynthID.
- PDFs: C2PA Content Credentials.
- Direct video input: not documented as supported.

Current documented file constraints to enforce before any future request:
- One file per request, maximum 50 MiB.
- Images: PNG, JPEG, WebP, GIF.
- Audio: MP3, Opus, AAC, FLAC, WAV, PCM; decoded duration must be no more than 60 seconds.
- Documents: PDF.
- Text: not part of the public file endpoint; text-verification access requires an application and is limited to approved organizations.

Preserve the provider's response shape and signal semantics:
- Parse each entry in `results` independently; do not expect a top-level `outcome`.
- Omitted signal entries mean that check does not apply to the file type; they are not `NOT_DETECTED` results.
- For image C2PA, record issuer, validation state, and AI-generation action semantics; only a trusted/valid OpenAI-issued manifest with an AI-generation action supports a detected outcome.
- For PDF C2PA, a detected signal means an OpenAI tool processed the file, not necessarily that it generated or edited the content.
- For SynthID, preserve the provider's detected/not_detected result without translating not_detected into a human-origin claim.
- Image and audio checks are eligible for ZDR at default rate limits; higher rate limits are not ZDR-eligible. Confirm account-level controls before implementation.
- Honor `Retry-After` for rate-limit responses; unsupported files and access-denied responses must not be retried as if transient.

The API is provider-specific. It is not a universal AI-content detector. For video, any future selected-frame workflow must be clearly identified as frame-level image checking, not video provenance verification.

## URL and QR security adapter

External reputation lookups must be separate from local heuristics. The request should minimize disclosure and must not transmit URL credentials, query strings, fragments, QR secrets, or personal data unless a reviewed provider contract explicitly requires it and the user has consented.

If no reputation provider is configured, report NOT_CHECKED; never report SAFE.

## Security and privacy requirements

- Keep provider credentials server-side only.
- Do not log raw media, complete sensitive URLs, tokens, QR payloads, or API keys.
- Enforce request size, MIME allowlists, file-signature checks, and processing timeouts.
- Reject private, loopback, link-local, and special-purpose destinations in any server-side URL fetch feature.
- Prevent SSRF; do not fetch arbitrary user-supplied URLs as part of the first TrustCheck release.
- Use explicit per-check consent for external processing.
- Default to no persistent media storage.
- Document provider, timestamp, retention, and deletion behavior.
- Use safe error messages and avoid leaking upstream response bodies or secrets.
- Add rate limiting only after Render ingress and client-address trust are verified.
- Add authentication, tenant isolation, audit integrity, and deletion controls before enterprise persistence.

## Acceptance tests

1. No external provider request occurs when consent is false.
2. Unsupported file type returns UNSUPPORTED.
3. Provider timeout returns ERROR, not a clean/safe result.
4. Provider outage returns ERROR and preserves the ability to inspect local evidence.
5. OpenAI NOT_DETECTED remains NOT_DETECTED; it is never converted to “human-made” or “authentic”.
6. A missing C2PA manifest is represented as NOT_PRESENT, not as a failed authenticity check.
7. YouTube metadata remains attributed to YouTube Data API v3 and does not become an authenticity verdict.
8. Local file analysis continues to operate without network access.
9. Arabic and English UI show equivalent check states and limitations.
10. Reports distinguish checks performed from checks not performed and include observation timestamps where available.

## Non-goals for the first release

- Universal deepfake detection.
- Universal AI-generated content detection.
- Automatic truth scoring.
- Antivirus certification or a guarantee that a link/file is safe.
- Automatic fetching of arbitrary URLs.
- Uploading videos or local files without explicit consent.
- Persistent enterprise case management before authentication, tenant isolation, and deletion controls are complete.

## Release gate

This document alone does not authorize an endpoint, deployment, external API call, new credential, paid provider, or change to the public website, Render, Cloudflare, YouTube API project, or YouTube review posture. Build and test on isolated branches first.
