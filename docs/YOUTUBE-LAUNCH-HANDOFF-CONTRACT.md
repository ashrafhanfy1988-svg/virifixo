# VIRIFIXO — YouTube Launch Handoff Contract

**Document state:** Proposed contract for discussion; not an implemented endpoint.  
**Approval state:** Requires written agreement from YouTube and a security/privacy review.  
**Current API:** Existing `POST /api/verify` accepts a public YouTube URL. This document proposes a separate launch-session exchange and does not change that endpoint.

## 1. Goal

Allow a YouTube-approved first-party action to open VIRIFIXO with the currently viewed video already identified. The viewer should not have to copy/paste a URL. A video reference must not itself authorize a review or prove that the caller is YouTube.

## 2. Trust boundary

Only a YouTube-controlled backend or an integration mechanism explicitly approved by YouTube may issue launch assertions. Browser-provided values such as `video_id`, `Origin`, `Referer`, query parameters, and user-agent strings are not proof of YouTube authorization.

Do not deploy a launch endpoint that accepts an unsigned video ID and treats it as an authenticated YouTube launch.

## 3. Proposed exchange

### Step A — YouTube issues a short-lived assertion

A YouTube-approved integration issues a signed assertion with an agreed issuer and audience. Proposed claims:

| Claim | Requirement |
|---|---|
| `iss` | Exact issuer identifier agreed with YouTube |
| `aud` | Exact VIRIFIXO launch audience |
| `sub` | Optional pseudonymous subject only if strictly needed |
| `video_id` | Exactly 11 characters: `[A-Za-z0-9_-]` |
| `iat` | Issued-at time |
| `exp` | Expiry; target lifetime 60–120 seconds |
| `jti` | Unique one-time assertion identifier |
| `nonce` | Optional request-binding nonce if required by the agreed protocol |

The signature algorithm, key distribution, rotation, issuer discovery, and token format must be selected jointly. Do not assume a shared secret or a particular JWT algorithm before YouTube confirms its supported mechanism.

### Step B — VIRIFIXO exchanges the assertion

Proposed request:

```http
POST /api/integrations/youtube/launch
Content-Type: application/json

{
  "assertion": "<short-lived-signed-assertion>"
}
```

The endpoint must validate signature, allowed algorithm, issuer, audience, expiry, issued-at skew, video ID format, and one-time `jti` use. It must reject unknown key IDs, unsigned tokens, algorithm confusion, malformed claims, expired assertions, and replayed assertions.

### Step C — VIRIFIXO creates a launch session

Successful response (illustrative only):

```json
{
  "ok": true,
  "launch_session": "<opaque-random-single-purpose-value>",
  "expires_in": 120
}
```

The launch session should be opaque, high entropy, short-lived, single-purpose, and stored server-side as a hash. It should be bound to the video ID and the minimum required integration context. It must not be a reusable API credential.

### Step D — Viewer explicitly starts verification

The panel may show the video context and a clear **Run verification** action. Creating a launch session must not silently start a YouTube API request or media analysis. The viewer's explicit action initiates the review.

The exact session-consumption endpoint and response schema remain to be agreed after YouTube confirms the integration model.

## 4. Required rejection behavior

| Condition | Expected behavior |
|---|---|
| Missing or malformed assertion | 400; no session |
| Invalid signature / unknown key | 401; no session |
| Wrong issuer or audience | 401; no session |
| Expired or future-dated assertion outside allowed skew | 401; no session |
| Replayed `jti` | 409 or 401; no session |
| Invalid video ID | 400; no session |
| Rate limit exceeded | 429; no session |
| Verification API unavailable/quota exhausted | Clear retryable error; no false report |
| Session expired, reused, or revoked | Reject; require a fresh launch |

Do not expose signature-validation details, key material, or internal exception text to callers.

## 5. Replay protection and deployment requirements

A process-local in-memory `jti` set is insufficient for multiple instances, restarts, or concurrent requests. Before enabling this integration, select a durable shared replay store with atomic insert-if-absent semantics and a TTL at least as long as the assertion validity window plus clock skew.

Likewise, launch-session storage must be shared across instances if the service can scale horizontally. If no durable store is configured, the launch endpoint must remain disabled and fail closed.

Key rotation must support a controlled overlap window for old and new public keys, with an emergency revocation procedure. Private signing keys remain with the issuer. VIRIFIXO stores only the agreed verification material.

## 6. Privacy and data minimization

- Do not request YouTube login credentials, cookies, or private account data.
- Avoid receiving a Google account identifier. If YouTube requires a subject claim, use a pseudonymous identifier and document necessity, purpose, retention, and deletion.
- Do not put assertions, session tokens, or secrets in URLs, browser history, analytics, or application logs.
- Redact authorization material from logs and error reporting.
- Do not retain YouTube API-derived data beyond the applicable policy window; review display, caching, and deletion behavior with YouTube before launch.
- Do not add cross-site tracking or unrelated analytics to the panel.
- Publish accurate privacy, cookie, retention, deletion, and contact disclosures before public use.

## 7. Origin, embedding, and browser security

CORS is not authentication. An allowed browser origin does not prove that a request was issued by YouTube. The official placement, frame/side-panel model, origin allow-list, CSP `frame-ancestors`, and any postMessage protocol must be explicitly agreed and threat-modeled.

If an iframe is used, validate the exact `event.origin`, message schema, expected source window, nonce, and message sequence. Never accept arbitrary parent origins or arbitrary redirect/return URLs. Do not weaken the current `frame-ancestors 'none'` policy until an approved embedding design exists.

## 8. Test plan required before implementation

1. Valid assertion from the approved issuer produces one short-lived launch session.
2. Invalid signature, `alg=none`, algorithm confusion, and unknown `kid` are rejected.
3. Wrong `iss`, wrong `aud`, invalid `iat`, expired `exp`, and excessive clock skew are rejected.
4. Invalid video IDs and extra/unexpected claims are rejected according to the agreed schema.
5. Replaying the same `jti` concurrently across two application instances yields exactly one successful exchange.
6. Restarting an application instance does not reset replay protection.
7. Launch session is single-purpose, expires, is bound to its video ID, and cannot be reused.
8. CORS/Origin spoofing alone never authenticates a request.
9. Tokens and secrets are absent from logs, URLs, browser storage, and error responses.
10. Rate limits and abuse monitoring work without trusting unverified forwarded headers.
11. Explicit viewer action is required before video verification begins.
12. Unavailable/private/deleted/restricted videos and API quota failures produce honest, non-authenticity-claiming states.

## 9. Activation checklist

The proposed endpoint must remain unimplemented/disabled until all are true:

- YouTube confirms the official integration surface and issuer/handoff protocol in writing.
- The exact token format, signing algorithm, key discovery/rotation, claims, and audience are agreed.
- A durable shared replay/session store is selected and tested.
- Privacy, retention, deletion, branding, and policy requirements are reviewed.
- Embedding/origin/CSP requirements are agreed.
- Staging environment and integration tests pass.
- YouTube API review status and approved use are confirmed.
- A separate change review approves production activation.

## 10. Current implementation boundary

This contract is a design artifact only. The current VIRIFIXO server does not expose `/api/integrations/youtube/launch`, does not validate YouTube-issued launch assertions, and does not create launch sessions. Existing `POST /api/verify` remains the public-URL workflow. No YouTube approval, official placement, or partnership is implied.
