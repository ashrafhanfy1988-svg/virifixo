# VIRIFIXO Android — Google Play Preparation

Status: preparation only. This branch is separate from `main` and from the YouTube API review work.

## Release gate

Do not publish, submit for production review, change the public website, alter the production API, or incur paid costs without Ashraf's explicit approval. No Play Console submission is authorized by this preparation work.

## Product direction

Prepare an Android product for VIRIFIXO that provides a useful mobile verification workflow rather than merely wrapping the public website. Keep the existing public web release unchanged while YouTube's review is pending.

## Work sequence

1. Audit the current web frontend and Render API contracts before selecting the Android implementation approach.
2. Define mobile screens and navigation for account, verification, local media inspection, results, and subscription management.
3. Preserve local-first handling of image/video files where currently supported; do not silently upload user media.
4. Design account identity and server-side entitlement checks. Subscription status and usage limits must be enforced by the backend, not trusted from client-only flags.
5. If digital features are sold inside the Android app, integrate Google Play Billing and verify purchases on the server. Support restore/manage subscription flows and clear cancellation terms.
6. Add privacy disclosures, account deletion, data retention details, support contact, and accurate Play Store listing content.
7. Test on physical Android devices and internal/closed tracks before any production release.

## Initial subscription hypotheses (not approved prices)

- Free: limited monthly checks.
- Personal: proposed USD 4.99/month.
- Professional: proposed USD 14.99/month.
- Business: proposed USD 49.99/month, subject to a separate business-account design.

These are research placeholders only. Do not configure live products or collect payments until pricing, costs, taxes, billing eligibility, and terms are reviewed and approved.

## YouTube and platform compliance

- Keep YouTube Data API use within the applicable YouTube Developer Policies and the existing review scope.
- Do not imply YouTube/Google endorsement, partnership, or approval.
- Do not store or expose API keys in the Android client.
- Do not add download/export of YouTube results or other restricted functionality.
- Clearly distinguish metadata indicators from proof of authenticity.
- A Google Play approval does not replace YouTube API compliance approval.

## Current release decision

Target decision date: 2026-12-31. If no official suitable YouTube offer has arrived by then, review readiness and costs with the project owner before deciding whether to publish.
