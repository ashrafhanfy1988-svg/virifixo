# VIRIFIXO Security Controls, Scope, and Test Readiness

**Status:** engineering documentation for an isolated review branch. This document does not describe a production deployment, independent security audit, malware-detection certification, or guarantee that a URL or file is safe.

## 1. Current scope in this branch

### SafeLink URL pre-check

The current `lib/safelink.js` implementation performs local, text-only URL inspection. It:

- accepts only HTTP and HTTPS URLs;
- rejects malformed, empty, overlong, credential-bearing, localhost, private-network, and selected special-purpose IP destinations;
- recognizes IPv4-mapped IPv6 and classifies the embedded IPv4 address;
- flags selected shorteners, punycode/Unicode host indicators, suspicious URL patterns, executable-looking download paths, and selected brand-impersonation patterns;
- flags sensitive query/fragment parameter names and redacts matching values from the normalized URL returned in the report;
- explicitly reports that redirects were not followed and external reputation was not checked.

The score and verdict are heuristic triage indicators, not a probability, threat-intelligence verdict, or proof of maliciousness/safety.

### QR Shield payload inspection

The current `public/qr-shield.js` implementation inspects decoded QR payload text without opening the destination. It recognizes or flags:

- HTTP/HTTPS URLs, including private/local destinations and direct IP addresses;
- non-web URI schemes, which are not launched automatically;
- redirect-style parameters, including nested/encoded URL values, which are inspected as text only;
- selected brand, bank/financial-service, and government-claim look-alikes;
- Wi-Fi configuration payloads, contact cards, and communication/location actions.

Wi-Fi passwords and detected credential/token values are intentionally not echoed in result objects. Contact and communication payloads require user review; they are not automatically saved, sent, or executed.

## 2. Privacy and network boundary

The SafeLink and QR Shield analyzers described above are deterministic local parsing/heuristic modules. They do not fetch a submitted URL, follow redirects, download a file, execute a payload, or query an external reputation service. This reduces exposure from automatic navigation but also means that the analyzers cannot observe server-side behavior, page content, DNS changes, or the eventual redirect destination.

Do not send raw user URLs to logs or analytics by default: URLs can contain personal data, access tokens, session identifiers, and other secrets. Preserve the existing redaction behavior and review any future telemetry design before implementation.

## 3. What these controls do not provide

These modules are **not**:

- an antivirus engine or endpoint protection product;
- a sandbox or malware detonation environment;
- a browser isolation system, firewall, VPN, DNS filter, or intrusion-detection system;
- a guarantee against phishing, malware, fraud, or zero-day attacks;
- an independent security audit or penetration-test result.

A low-risk or no-known-indicators result must never be worded as “safe,” “clean,” “verified,” or “virus-free.” Users should verify unexpected links through a trusted, independently obtained source and should not install or run files from untrusted origins.

## 4. Required test gates before any release consideration

1. Run the full repository test suite on the exact candidate commit and retain the CI run URL and commit SHA.
2. Add and pass regression cases for URL parser edge cases, IP address ranges, encoded/nested redirects, Unicode/IDN look-alikes, credential/token redaction, and QR payload formats.
3. Verify in a real browser that the user interface displays warnings accurately, does not navigate automatically, and does not expose secret values in rendered output, browser console, or network requests.
4. Verify mobile behavior on supported Android devices, including permission denial, malformed QR data, offline operation, and screen-reader labels.
5. Perform dependency and static-analysis checks; review findings rather than relying only on a zero-count summary.
6. Before enabling any external reputation provider, define data minimization, consent, retention, provider terms, failure behavior, and whether submitted URLs may contain credentials.
7. Obtain independent security review and document findings and remediation before making security-certification or enterprise-readiness claims.

## 5. Release and YouTube-review boundary

This document and the associated branch are isolated development work. They do not authorize merging to the default branch, publishing a new website/API build, changing Render or Cloudflare production settings, altering YouTube API behavior, or incurring paid-service costs. Keep the current public version and YouTube review posture unchanged unless the project owner explicitly approves a separately assessed change.

## 6. Evidence record

Record each verification with:

- commit SHA and branch;
- exact command or workflow name;
- date/time and runtime version;
- pass/fail result and test count;
- artifact or CI run link;
- unresolved warnings and known limitations.

A passing automated test suite is evidence only for the cases it executes. It is not a substitute for browser, mobile, integration, or independent security testing.
