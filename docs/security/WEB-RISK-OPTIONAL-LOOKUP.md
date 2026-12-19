# VIRIFIXO — Optional Google Web Risk URL Lookup

**Status:** Backend adapter and tests in an isolated draft branch only. It is not deployed, configured, or enabled in production.

## Purpose and limits

This adapter is a narrowly scoped URL-reputation lookup for external HTTP/HTTPS destinations. It checks whether the normalized URL appears on Google Web Risk threat lists for:
- MALWARE
- SOCIAL_ENGINEERING
- UNWANTED_SOFTWARE

It does **not** scan files, YouTube video streams, Android applications, accounts, or devices. It is not antivirus and cannot guarantee that a URL or device is safe.

## Consent and data flow

The endpoint is `POST /api/safelink/check`. It requires an explicit JSON boolean `consent: true`. Without consent, the request is rejected before any provider call. If no server-side `GOOGLE_WEBRISK_API_KEY` is configured, the endpoint returns `NOT_CHECKED` and does not call Google.

Before sending a URL to Google, the adapter:
- accepts only HTTP or HTTPS;
- rejects embedded username/password credentials;
- rejects non-default ports;
- rejects IP addresses, localhost, private/local/reserved hostnames, and YouTube URLs;
- strips query strings and fragments to avoid disclosing tokens or personal query data;
- returns `queryRemoved` and `fragmentRemoved` flags so the caller can disclose that the lookup was performed on a normalized, partial URL.

The backend sends the API key in the `X-Goog-Api-Key` header, not in the URL, and rejects redirects. No URL or key is logged. A conservative in-memory limit of 20 lookups per minute and 100 per day is applied per running server process; this is a basic quota guard, not a substitute for a distributed production rate limiter. Unknown provider threat categories fail closed as UNAVAILABLE rather than being treated as no indicator. No URL or key is logged. The client consent UI and privacy disclosure are not implemented in this branch; therefore, the feature must not be exposed to users until that UI is built and reviewed.

## Result semantics

- `WARNING`: Google Web Risk returned one or more recognized threat types for the normalized URL.
- `NO_INDICATOR_FOUND`: the provider returned no threat types for that normalized URL. This is not a clean bill of health.
- `NOT_CHECKED`: consent was absent, the URL was invalid, or the provider key is not configured.
- `UNAVAILABLE`: the provider request failed, timed out, or was rate-limited.

The response includes provider, timestamp, normalized URL, removed-query/fragment flags, and a generic advisory status. It does not expose raw threat-list categories, cache details, or Google's underlying list data, because Google states that Web Risk information must not be redistributed. The endpoint does not automatically block playback or navigation; it is advisory evidence.

## Commercial and cost boundary

Google's current published Web Risk Lookup API pricing lists up to 100,000 URI lookups per month at no charge and USD $0.50 per 1,000 calls above that tier. Other Google Cloud resources, quotas, billing requirements, and policy obligations may apply. No billing, key creation, provider request, or production deployment is authorized by this branch.

Official documentation:
- Pricing: https://cloud.google.com/web-risk/pricing
- Lookup API: https://docs.cloud.google.com/web-risk/docs/lookup-api

VirusTotal's Public API is explicitly prohibited for commercial products and services; a separate paid Private/Premium agreement is required for commercial use. VIRIFIXO must not use the public API in a subscription or commercial release:
- https://docs.virustotal.com/docs/api-overview
- https://docs.virustotal.com/docs/difference-public-private

## Validation

Automated tests use mocked provider responses only. They cover URL normalization, query/fragment removal, local/IP/YouTube rejection, consent, missing provider configuration, API key header placement, redirect rejection, warning/no-indicator semantics, non-redistribution of raw provider threat categories, and safe error mapping. No live Google Web Risk API request is made in CI.

## Release prerequisites

1. Obtain explicit owner approval for provider activation, any Google Cloud billing setup, and external URL sharing.
2. Create a user-facing consent step that clearly names Google Web Risk and shows exactly which normalized URL will be sent.
3. Review privacy policy, terms, retention, quotas, rate limits, and cost controls.
4. Configure the API key only as a server-side secret; never add it to the APK or source.
5. Add an opt-in Android UI action and clear `NOT_CHECKED` / `UNAVAILABLE` states.
6. Test on a labeled benign/phishing/malware URL corpus with false-positive review.
7. Keep the result advisory and never describe it as antivirus or device protection.
