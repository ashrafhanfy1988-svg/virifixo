# CyberShield Trust Signals — Increment 1

**Status:** Development prototype only. Not part of the published VIRIFIXO release.

## Purpose

Add a conservative, explainable review layer for:
- messaging-app impersonation and look-alike domains;
- unsolicited device-linking, pairing, QR, session, and verification-code prompts;
- spyware-delivery *lure language* in pasted text;
- exact host matches against a separately configured, provenance-bearing threat-intelligence list.

This increment analyzes only text and URL strings explicitly pasted by the user. It does not decode QR images, open links, query DNS, contact reputation services, inspect a phone, or read messaging-app sessions.

## Result contract and confidence boundaries

| Result level | Meaning | What VIRIFIXO may say |
|---|---|---|
| Preliminary signal | A phrase or URL pattern deserves review | “Potential indicator detected” |
| Suspicious pattern | Multiple risk cues or a non-official look-alike domain | “Suspicious pattern — verify independently” |
| Known IOC match | Exact host match against a configured source record with source and last-verified date | “Matches a reported indicator; verify source scope and freshness” |
| Confirmed compromise | Requires independent device/forensic evidence outside this text-only module | **Never emitted by this module** |

The output always sets `confirmedDetection: false`. A recognized official messaging domain is context only and never certifies that a message or action is legitimate.

## Spyware indicator boundaries

The prototype can flag generic lures involving urgent device updates, cleaners, app installs, configuration profiles, or certificates. These are *social-engineering indicators*, not spyware detection. No Pegasus, zero-click, exploit, infection, or device-compromise claim is made. A link-only check cannot establish that a device is infected or that a zero-click exploit occurred.

Actual spyware triage would require a separately approved, consent-based forensic workflow, trusted and current indicators, platform-specific acquisition, chain-of-custody controls, and specialist interpretation.

## Messaging impersonation and device-linking

- Maintain an explicit list of recognized official domains, with a review date and ownership source before production use.
- Treat brand names on unrelated domains as look-alike indicators, not definitive attribution.
- Flag QR/device-pairing language combined with urgency or one-time-code requests.
- When the caller explicitly identifies input as a QR payload, flag pairing/session-related URL path terms as preliminary context only; ordinary pasted URLs do not receive this QR-specific finding.
- Never ask users to paste one-time passwords, recovery codes, session tokens, or message contents containing secrets.
- Never open or auto-follow a device-linking URL or QR destination.

## Threat-intelligence feed requirements

Any future feed adapter must retain source name, indicator type, confidence, first-seen, last-seen, last-verified, expiry, license/redistribution terms, and a provenance URL. Expired or unverified indicators must not be presented as current. The current prototype accepts caller-supplied exact host records only; records require a non-empty source, a valid `YYYY-MM-DD` last-verified date no more than 30 days old, a valid optional expiry date that has not passed, and a syntactically valid host-only value. Future-dated, stale, expired, malformed, or unprovenanced records are ignored. No feed is connected.

## Privacy and safety

- Input is processed in memory by the local module; no network operation is performed.
- Do not persist pasted text, QR payloads, URLs with tokens, or account identifiers in logs or analytics.
- Redact query strings and fragments from diagnostic output.
- Limit input size, URL count, and indicator count.
- Do not expose or echo passwords, OTPs, Wi-Fi credentials, session cookies, or bearer tokens in results.

## Validation

Automated tests cover text heuristics, official-domain context, look-alike domains, provenance-bearing IOC matching, and non-confirmation semantics. These tests do not establish real-world detection accuracy, browser integration, mobile compatibility, or forensic capability.

## Acceptance gates before any user-facing release

1. Independent security review of parsing, Unicode/Punycode handling, false positives, and threat-feed trust.
2. Documented source and licensing review for every official-domain list and IOC feed.
3. Browser UI with explicit local-only disclosure and a clear “preliminary / not confirmed” status.
4. Privacy review proving no secrets or submitted payloads are transmitted or logged.
5. Regression tests plus desktop and mobile browser testing.
6. Separate written approval before merging or deploying to the published release.


## Financial and government impersonation signals — Increment 2

The local heuristic layer looks for combinations, not isolated keywords:
- Banking/payment language combined with an action request, urgency, or a personal-data / verification-code request.
- Government, legal, tax, traffic, or public-service language combined with a threat, urgency, a personal-data request, or a link.

Arabic and English patterns are included. A generic mention of a bank or ministry, or generic urgency by itself, is not enough to trigger these categories. These patterns remain suspicious-language indicators only: they do not authenticate the sender, identify the real institution, or prove impersonation or fraud.

## Evidence log and privacy contract

Each generated finding receives a local evidence ID, rule code, level, trigger category, source type, short explanation, and bounded contextual detail. The evidence log does not store the submitted message body. Query strings and fragments are not copied into evidence. The analyzer itself processes input in memory and does not persist or transmit it. This statement applies to this local analyzer only, not automatically to surrounding browser extensions, hosting, analytics, or other application modules.

Do not ask users to paste card numbers, passwords, PINs, OTPs, recovery codes, national identifiers, or private session links. The analyzer is a heuristic text review, not a bank / government authentication service, anti-fraud guarantee, or confirmed incident detector.

Additional tests cover Arabic and English banking and government patterns, benign informational mentions, generic urgency, evidence provenance, and non-echoing of submitted secrets.
