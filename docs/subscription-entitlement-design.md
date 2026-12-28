# VIRIFIXO detailed-report entitlement design

## Current implementation boundary

The free preliminary report remains available without an account. Detailed technical evidence is intended for eligible paid plans, but **subscription sales and access are not active** in this preview.

The module at `server/subscription-entitlement.js` verifies a short-lived server-signed HS256 entitlement token. It is a reusable authorization primitive, not a complete subscription system.

## Security properties implemented

- Accepts only HS256 JWT-shaped tokens with an exact `typ: JWT` header.
- Requires a signing secret of at least 32 UTF-8 bytes.
- Verifies the HMAC signature with constant-time comparison.
- Enforces issuer `virifixo`, audience `virifixo-detailed-report`, expiry, optional not-before and issued-at times.
- Allows only `professional` or `enterprise` plans and requires the `report:details` scope.
- Can bind a token to a specific report ID.
- Middleware denies access by default; missing server configuration returns HTTP 503.
- No secret, signing key, token, or customer data is embedded in frontend code.

## Not implemented (must not be represented as active)

- User registration, login, identity verification, or account recovery.
- Payment provider integration, checkout, invoices, refunds, taxes, or subscription lifecycle.
- A trusted backend that issues tokens after confirming payment and subscription status.
- Report storage, report ownership checks, revocation, renewal, or audit logging.
- A protected detailed-report API route wired to this middleware.
- Any live subscription entitlement secret in Render.

## Required before production activation

1. Select and integrate an identity provider; establish stable server-side user IDs.
2. Select a payment provider and verify payment/subscription events server-to-server (including webhook signature verification and idempotency).
3. Keep subscription state in a server-side datastore; never trust plan names supplied by the browser.
4. Issue short-lived entitlement tokens only after checking active subscription state; include user, plan, scope, and report ID.
5. Add a protected report-detail endpoint and verify both entitlement and report ownership on every request.
6. Add revocation/expiry handling, rate limits, audit events, privacy retention rules, and abuse monitoring.
7. Test unauthorized, expired, revoked, cross-account, cross-report, replay, webhook, and billing edge cases.
8. Only then configure `VIRIFIXO_ENTITLEMENT_SECRET` in the server's secret manager and enable paid access.

## Operational rule

Do not add `VIRIFIXO_ENTITLEMENT_SECRET` to the live Render service and do not enable checkout as part of this preview-only work. A token verifier alone cannot prove that a customer has paid; only a trusted server-side billing and identity flow can establish that.
