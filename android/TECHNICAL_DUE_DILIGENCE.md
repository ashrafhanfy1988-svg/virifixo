# VIRIFIXO — Technical Due-Diligence Index

**Purpose:** Internal preparation for an independent technical evaluation, partnership discussion, or potential acquisition review.  
**Status:** Preparation document only. It is not an offer, valuation, warranty, or claim of endorsement by YouTube or Google.

## Product summary

VIRIFIXO is an independently developed media-verification project. Its current product direction combines:
- YouTube video/channel metadata checks through a server-side YouTube Data API integration.
- Local image/video inspection concepts, including available metadata and sampled video frames.
- An Android application track intended to package verification workflows for mobile use.

VIRIFIXO is not affiliated with, endorsed by, or approved by YouTube or Google.

## Capability status — distinguish implemented from proposed

### Existing project evidence
- Public web application and supporting Node.js API exist.
- API health endpoint and YouTube Data API v3 integration have been exercised previously.
- The Android work branch contains a Capacitor-based application shell and local security-tool modules.
- Automated CI checks have previously passed for JavaScript syntax, API integration, URL parser tests, EXIF parsing, and a debug APK build.
- PR #57 remains a draft and is not merged into the production branch.

### Android security-tool limitations
- SafeLink is a local URL-pattern heuristic, not an antivirus or live reputation scanner.
- QR Shield parses QR content locally and avoids automatically opening extracted links.
- Neither tool guarantees a URL or file is safe.
- Physical-device validation of the new SafeLink/QR Shield flow remains outstanding.

### Proposed capabilities — not to be represented as currently available
- AI-based manipulation detection and confidence reporting.
- Reverse-origin/source tracing.
- Broader platform input such as TikTok.
- Threat-intelligence reputation lookups and file malware scanning.
- Accounts, subscriptions, paid plans, and enterprise administration.

## Evidence package to assemble

| Area | Evidence required | Current status |
|---|---|---|
| Source control | Repository ownership, branches, PR history, release tags | Repository available; ownership/legal review pending |
| Build | Reproducible clean build, toolchain versions, signed artifact hashes | CI debug build evidence exists; reproducibility and persistent signing pending |
| Android identity | Package IDs, version codes, signing certificate fingerprints | Preview package ID identified; all installed variants still need inventory |
| Testing | Automated tests plus physical-device test matrix | Automated evidence exists; new security tools need device tests |
| API | Endpoint contract, quota behavior, key isolation, error handling | Existing API integration; policy review and continued operational evidence needed |
| YouTube policy | Current API Services compliance and review outcome | Review outcome pending; do not claim approval |
| Privacy | Actual data-flow map, retention/deletion behavior, privacy/terms consistency | Documentation exists; independent verification pending |
| Security | Dependency audit, SBOM, secret scan, threat model, vulnerability review | Not yet complete |
| IP and licensing | Contributor/assignment history, dependency licenses, trademark/domain rights | Legal/IP diligence pending |
| Commercial | Cost model, support obligations, roadmap estimates, transfer inventory | Not yet prepared |

## Required technical diligence before any buyer-facing readiness claim

1. Rebuild from a clean checkout and preserve logs, commit SHA, toolchain versions, and artifact hashes.
2. Inventory every Android application ID, version code, version name, and signing-certificate fingerprint.
3. Confirm no YouTube API key, private token, keystore, or service-account credential is packaged in the app or repository history.
4. Generate a software bill of materials and review dependency licenses and known vulnerabilities.
5. Map all network requests and confirm local media files are not uploaded in the current mobile workflow.
6. Verify retention, deletion, and YouTube-specific data display restrictions against the actual implementation and applicable policies.
7. Complete physical-device testing on supported Android versions, including Arabic/RTL and offline behavior.
8. Document all known defects, limitations, third-party dependencies, operating costs, and outstanding review items.
9. Prepare a transfer inventory covering source repositories, domains, hosting, API configuration, documentation, trademarks, and third-party licenses.
10. Obtain appropriate legal review of IP ownership, privacy obligations, and any proposed transaction terms.

## Transaction-readiness principles

- Do not quote a valuation until technical, legal, operating-cost, and market diligence are available.
- Do not imply a buyer has expressed interest unless there is a documented communication.
- Do not describe YouTube or Google as a partner, customer, endorser, or acquirer.
- Do not send source code, credentials, personal data, or confidential materials to a prospective buyer without an approved process.
- Keep production services and the YouTube API review environment unchanged during the current review.
- Any outreach or disclosure to a company requires the owner's explicit instruction.

## Current release decision

The Android branch is for internal preparation. It is not approved for public release, Google Play submission, subscription sales, or production deployment. A successful CI build is not equivalent to device validation or release approval.

## Android PR #57 — security review update (16 December 2026)

### CI evidence inspected
- PR #57 remains open and draft; its base is the isolated Android API-preview branch, not `main`. No merge or production deployment was performed.
- GitHub Actions Android debug build run #147 completed successfully: https://github.com/ashrafhanfy1988-svg/virifixo/actions/runs/49761388558
- The workflow log was inspected directly: 18/18 Node regression tests passed; 15 base API integration assertions passed; stale-response cancellation, request-privacy, player-reset, YouTube type-switch race guards, and local-media assertions passed; EXIF parser tests passed; native project generation, Gradle debug build, and artifact upload passed.
- The run used ephemeral runner signing because the four persistent signing secrets were empty. Its APK is not approved as an update to any existing phone installation.
- Android application ID in `mobile/capacitor.config.json`: `com.virifixo.mobile.apipreview`; display name: `VIRIFIXO API Preview`.

### Source-level security observations
- `mobile/www/security-tools.js` renders user-controlled analysis output with `textContent`, `createTextNode`, and DOM element creation rather than injecting user strings as HTML.
- SafeLink's current analyzer parses URL text locally, rejects unsupported schemes, embedded credentials, and identified private/special destinations, and returns limited heuristic indicators. Its UI handler does not call network APIs or open the destination.
- QR Shield analyzes decoded payload text locally, does not automatically launch extracted URLs, avoids returning Wi-Fi credentials or URL query/fragment token values, and inspects nested redirect parameters without following them.
- QR image decoding validates MIME type and file size, caps image dimensions, payload length, and number of returned codes, and closes decoded image bitmaps in a `finally` block.
- The Android UI handles unavailable `BarcodeDetector` by asking the user to paste decoded QR text; it does not fall back to uploading the image.

### Limitations and remaining gates
- These are source-review observations and automated CI results, not a penetration test, malware scan, reputation lookup, or proof of real-device behavior.
- SafeLink and QR Shield remain heuristic inspection tools. They do not establish that a destination or file is safe and must not be marketed as antivirus or endpoint protection.
- Physical Galaxy A16 validation remains outstanding: installation identity, certificate comparison, SafeLink and QR scenarios, QR image decoder support, airplane-mode behavior, Arabic/RTL rendering, app relaunch, and resource handling.
- Stable signing, package/certificate compatibility, dependency and license review, SBOM, secret scanning, privacy review, and Play policy review remain release gates.

- Follow-up hardening: SafeLink now recursively inspects URL-valued redirect parameters up to a bounded depth, decodes nested URL text a limited number of times, and flags nested private/special-purpose destinations without contacting them. Regression coverage was added for a double-encoded loopback destination. This change is pending the newly triggered PR CI run and must not be described as passed until that run completes.
- Content Security Policy: no CSP meta/header was found in the Android WebView HTML. Evaluate a restrictive policy that still permits the required local scripts, Render API request, YouTube player frames, and local media blob URLs; validate it on-device before adoption.

- CI caught a JavaScript regular-expression syntax error in the first nested-redirect implementation (run #151 failed at the Android regression-test step before APK compilation). The malformed escaping was corrected in commit `537e668f5d8e16ac2596a2534ff13e25f4971864`. A fresh CI run for the corrected commit is required; the earlier failure is retained as evidence that the regression gate is active.

- Follow-up CI run #153 validated the corrected nested-redirect implementation: all 18 Android security regression tests passed, including the double-encoded nested loopback case. The run then stopped at persistent-signing configuration because the workflow wrote the keystore path to `GITHUB_ENV` but did not export it into the current step process. This is a workflow issue, not a keystore/password mismatch; the four configured secret values were present (never print or copy them into logs).
- Workflow correction: export `ANDROID_KEYSTORE_PATH` in the current shell before invoking the signing configuration script, while continuing to persist it through `GITHUB_ENV` for the Gradle build step. Commit: `cee58fa24c8cc273149defda52272a18c0e7cd02`. Await a new CI run before claiming persistent signing or APK build success.

### Android dependency and WebView policy review
- The mobile package manifest declares only pinned Capacitor runtime packages `@capacitor/android` and `@capacitor/core` (9.2.0), plus the pinned Capacitor CLI (9.2.0) as a development dependency. This is a manifest-level observation; transitive dependency/license and vulnerability review remains outstanding.
- The local WebView page currently uses an inline application script and inline styles, loads four local JavaScript modules, calls only the configured VIRIFIXO API for YouTube metadata, embeds YouTube's privacy-enhanced player, and displays YouTube thumbnails plus local `blob:`/data media previews. No third-party script include was identified in the page.
- CSP remains a release gate, not yet enabled. Candidate directives must be tested against actual Android WebView behavior and should narrowly cover local scripts, the Render API in `connect-src`, the privacy-enhanced YouTube frame in `frame-src`, required thumbnail hosts and `data:`/`blob:` images, and local `blob:` media. Existing inline script/style usage means a policy cannot simply block inline execution without first refactoring the page or introducing nonces/hashes. No CSP has been deployed or asserted as active.
