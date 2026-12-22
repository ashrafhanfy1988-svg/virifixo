# VIRIFIXO Android — API, Accounts, and Billing Design

Status: architecture proposal only. No live accounts, payments, products, or production API changes are authorized.

## Existing API baseline

The current Node.js / Express service exposes:
- GET /health
- POST /api/verify with { "type": "video" | "channel", "url": "https://..." }

It uses the server-side YOUTUBE_API_KEY and YouTube Data API v3. This API is not an account or subscription service.

## Proposed service separation

Keep the current YouTube verification route stable during the YouTube review. Add new account and billing functionality only after a separate implementation review and explicit approval for any production backend change.

Suggested logical modules:
- Identity: account registration, email verification, login, logout, password reset, account deletion.
- Entitlements: server-side plan and feature limits.
- Usage ledger: atomic usage reservation and settlement, with idempotency.
- Google Play: purchase-token receipt, Google Play Developer API verification, subscription state synchronization, acknowledgement/consumption where applicable.
- Audit: minimal security and billing events, with documented retention.

## Proposed API shapes (not implemented)

### Identity
- POST /v1/auth/register
- POST /v1/auth/login
- POST /v1/auth/logout
- POST /v1/auth/password/reset
- DELETE /v1/account

Use short-lived access tokens and rotating refresh tokens. Store password hashes using a modern password-hashing algorithm with per-user salts. Rate-limit authentication and recovery endpoints. Avoid collecting unnecessary profile data.

### Entitlements
- GET /v1/me
- GET /v1/entitlements
- GET /v1/usage

The server is authoritative. The app must never grant paid access based on a locally stored flag, a client-supplied plan name, or an unverified purchase response.

### Usage
- POST /v1/usage/reservations
- POST /v1/usage/reservations/{id}/settle

Reserve usage before billable work, settle once, and use idempotency keys to prevent duplicate charges. Define whether failed API calls consume quota; disclose that rule to users.

### Google Play purchase verification
- POST /v1/billing/google-play/verify
  Request: product identifier, purchase token, app package identifier, and an idempotency key.
  Response: verified subscription state and server-calculated entitlement summary only.

Server responsibilities:
1. Authenticate the account and validate that the purchase token is associated with the expected app package and product.
2. Verify the purchase with the Google Play Developer API from the server using restricted service-account credentials.
3. Validate product ID, purchase state, expiry, cancellation, grace period, hold, and revocation state.
4. Bind the verified purchase token to one VIRIFIXO account under a documented transfer policy.
5. Persist only the minimum purchase metadata needed to enforce entitlement and support reconciliation.
6. Process Google Play Real-time Developer Notifications through an authenticated backend endpoint and re-check authoritative state with Google.
7. Handle duplicate notifications and requests idempotently.
8. Never trust the Android client as the source of truth.

## Provisional plans — not approved

- Free: small monthly allowance.
- Personal: proposed USD 4.99/month.
- Professional: proposed USD 14.99/month.
- Business: proposed USD 49.99/month.

No prices, quotas, products, trials, or renewal terms are approved. Before creating products, calculate YouTube API quota costs, hosting, support, taxes, Google Play fees, and refund exposure. Confirm regional availability and applicable billing rules.

## Data protection
- Do not upload image/video files in the initial Android release.
- Do not put YouTube API keys, service-account credentials, signing secrets, or private tokens in the app.
- Encrypt network traffic with HTTPS; protect refresh tokens using Android Keystore-backed storage.
- Define retention and deletion for accounts, usage records, billing records, and security logs.
- Provide a working in-app account deletion route and a public web deletion route if required by applicable Play policy.
- Data Safety declarations and privacy policy must reflect observed behavior, not planned behavior.

## Security and operational controls
- Rate-limit login, registration, verification, usage, and billing endpoints.
- Apply request-size limits, schema validation, and strict CORS/origin rules where applicable.
- Keep billing verification credentials separate from the YouTube API key.
- Add monitoring for failed verification, duplicate purchase tokens, entitlement mismatches, and abuse.
- Maintain staging tests with Google Play license testers before any production product is activated.
- Document incident response and support/refund handling.

## Explicit release gates
- No production account service before security and privacy review.
- No live billing products before price/terms/cost approval.
- No production API deployment without explicit approval.
- No Play Console production submission or public release without explicit approval.
