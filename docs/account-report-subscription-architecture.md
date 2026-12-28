# VIRIFIXO Account, Report Ownership and Subscription Architecture

Status: design-only proposal. This document does not enable authentication, billing, paid access, production configuration, or deployment.

## 1. Current verified baseline

The current `server.js` provides the YouTube Data API proxy and basic HTTP hardening. It does not currently implement user accounts, authenticated sessions, persistent report ownership, subscription state, payment checkout, or payment webhooks.

The Android/local report flow must not be treated as a trusted source of subscription status. A client-side flag, local storage value, URL parameter, or edited request must never grant paid access.

## 2. Product access model

- **Free:** the agreed basic report summary and the checks actually performed, including explicit `NOT_TESTED` states and limitations.
- **Paid:** additional report detail, evidence, and extended analysis only where the corresponding capability genuinely exists and has passed validation.
- A payment must never change a check result or turn an unperformed check into a successful one.
- Reports created locally and never uploaded remain local to the device. Server-owned reports require an authenticated owner identity.

## 3. Proposed architecture

Keep the existing YouTube API routes isolated. Add separate modules for identity verification, report persistence, entitlement decisions, and payment-provider integration.

### Identity

Use a maintained hosted identity provider with OpenID Connect / OAuth 2.0 Authorization Code + PKCE. Do not build password storage or authentication cryptography from scratch.

The provider must be evaluated for Saudi Arabia availability, account recovery, data residency/privacy terms, pricing, and exportability before selection. No provider is selected or connected in this design-only phase.

For browser sessions, prefer server-issued cookies with `HttpOnly`, `Secure`, and an appropriate `SameSite` policy, plus CSRF protection for state-changing requests. Do not store long-lived access or refresh tokens in localStorage. Validate issuer, audience, signature, expiry, nonce/state, and allowed algorithms on the server.

### Persistence

Use a managed PostgreSQL database for durable ownership and subscription records. Do not store payment card details. Database credentials remain server-side and are never bundled into web or Android assets.

Proposed minimum tables:

- `users`: internal UUID, identity-provider subject, created/updated timestamps, account state.
- `reports`: report UUID, owner user UUID (nullable only for explicitly anonymous/local flows), report schema version, created timestamp, report JSON, visibility/deletion state.
- `subscriptions`: internal UUID, user UUID, provider name, provider customer/subscription references, normalized status, current period end, cancellation timestamp, updated timestamp.
- `payment_events`: provider, unique provider event ID, event type, received/processed timestamps, processing outcome; unique constraint on provider + event ID.
- `entitlement_audit`: user UUID, entitlement, decision, reason, source record, timestamp; avoid storing secrets or full payment payloads.

Use foreign keys, restrictive access roles, parameterized queries, migration files, backups, and retention/deletion procedures. Report ownership must be checked on every read, export, update, and delete operation; an unguessable report ID is not authorization.

### Report ownership

- The server derives the owner from the verified session, never from a client-supplied `userId`.
- On create, associate a persisted report with the authenticated user.
- On read/export/update/delete, require both report ID and matching authenticated owner.
- Return a consistent not-found response for absent and non-owned report IDs to reduce identifier probing.
- Do not expose private account information through public report URLs.
- Local-only reports remain on-device and are not silently uploaded.

### Entitlement enforcement

A single server-side entitlement service must decide access. It reads normalized subscription state from the database and applies an explicit policy:

- `active` and `trialing`: grant the configured paid entitlement only for the valid period.
- `past_due`, `unpaid`, `incomplete`, `incomplete_expired`, `canceled`, `paused`, unknown, or stale state: do not grant by default; apply a documented grace policy only if approved.
- Never accept a client-provided plan, expiry date, subscription status, or payment-success flag.
- Re-check entitlement on every paid API operation, not only when the UI initially loads.

### Payment provider

Keep the provider behind a server-side adapter. Select a provider only after confirming that a Saudi legal merchant can onboard, accept the intended payment methods/currencies, receive payouts, handle refunds/disputes, and meet applicable tax and consumer requirements.

The checkout flow must be server-created and tied to the authenticated user and an internal order/reference. The browser must not be able to choose an arbitrary amount or user ID. No provider SDK, API secret, live checkout, or production webhook is added in this phase.

Webhook requirements:
- Verify the provider signature against the raw request body using a server-only secret.
- Reject invalid signatures and enforce timestamp/replay controls where supported.
- Persist each event ID under a unique constraint and process idempotently.
- Do not trust the browser redirect as proof of payment.
- Update subscription state from verified provider events and reconcile periodically with the provider.
- Record failures for retry and alerting without logging secrets or full sensitive payloads.

## 4. Proposed API contract (not implemented)

- `GET /api/account`: authenticated account summary and server-derived entitlements.
- `POST /api/reports`: persist a report for the authenticated owner.
- `GET /api/reports/:reportId`: owner-only report retrieval.
- `DELETE /api/reports/:reportId`: owner-only deletion, subject to retention policy.
- `POST /api/billing/checkout`: create a provider checkout session for a server-defined product/price.
- `POST /api/billing/webhook/:provider`: verify and process provider events.
- `GET /api/billing/subscription`: return normalized server-side subscription state.

All routes must have request validation, rate limits, structured safe errors, audit events, and tests. Billing endpoints remain unavailable until provider configuration and approval are complete.

## 5. Security and privacy acceptance tests

Before any paid feature is enabled, automated and integration tests must prove:

1. Unauthenticated requests cannot read or persist account-owned reports.
2. User A cannot read, export, modify, or delete User B's report, even with a known report UUID.
3. A forged client `userId`, `plan`, `isPaid`, or `subscriptionStatus` has no effect.
4. Expired, canceled, unpaid, unknown, and stale subscriptions do not receive paid access.
5. A valid active subscription grants only the configured paid capability.
6. Replayed webhook event IDs do not create duplicate subscription changes or entitlements.
7. Invalid webhook signatures are rejected.
8. Browser return/redirect URLs cannot independently mark an invoice as paid.
9. CSRF, session expiry, logout, account recovery, and rate-limit behavior are tested.
10. Secrets, session tokens, card data, and private report content do not appear in logs, client bundles, or error responses.
11. Account deletion and report deletion follow a documented retention and backup-expiry policy.
12. Free report output remains available and accurate regardless of payment-provider outage.

## 6. Rollout gates

1. Review this design and choose an identity provider and a payment provider only after their Saudi onboarding and privacy requirements are verified.
2. Implement migrations and the identity adapter on an isolated branch with test-only configuration.
3. Implement report ownership and cross-account authorization tests.
4. Implement entitlement logic with a fake provider and deterministic fixtures.
5. Add payment sandbox integration only after provider choice and explicit approval.
6. Complete security review, integration tests, and manual acceptance.
7. Obtain separate explicit approval before adding production secrets, enabling live payments, merging, or deploying.

## 7. Explicit non-goals in this change

- No authentication or payment provider is connected.
- No database is provisioned or migrated.
- No credentials, API keys, webhook secrets, or production environment variables are added.
- No live or sandbox payment request is sent.
- No existing YouTube route, Android release, Render service, Cloudflare Worker, or production deployment is changed.
- No pull request is merged.
