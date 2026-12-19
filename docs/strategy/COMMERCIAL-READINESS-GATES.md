# VIRIFIXO Commercial Readiness Gates
**Prepared:** 19 December 2026  
**Purpose:** Prevent premature outreach and distinguish code completion from buyer-ready evidence.

## Gate A — Core Android experience
- [ ] Current APK package name, version, signer, and SHA-256 recorded.
- [ ] Non-destructive install/update path proven against the existing Galaxy A16 installation.
- [ ] Report button appears only after a successful, matching YouTube video check.
- [ ] Report contains title, channel, channel ID/link, video ID, description, publication date, duration, views, likes, comments, source, timestamp, and limitations.
- [ ] Copy, native share, and save/download each tested on-device.
- [ ] Changing the URL invalidates old results and report exports; a new valid YouTube URL remains playable.
- [ ] A valid YouTube video can be played without completing a VIRIFIXO report; no extra confirmation dialog or report gate exists.
- [ ] Arabic and English layouts tested for readability and accessibility.
- [ ] Offline local URL/QR behavior tested with network disabled.

## Gate B — Security claims and actual protection
- [ ] Threat-intelligence provider selected only after terms, privacy, pricing, and rate limits are reviewed.
- [ ] URL reputation checks are server-side or otherwise protected from key extraction.
- [ ] Malicious URL test corpus includes phishing, malware distribution, benign URLs, redirects, shortened links, internationalized domains, and false-positive edge cases.
- [ ] QR tests cover benign URLs, suspicious redirects, malformed codes, and non-URL payloads.
- [ ] Video and image analysis claims are tied to actual supported parsers/models and test evidence.
- [ ] A "not detected" or "no indicator found" result is never presented as proof of safety or authenticity.
- [ ] No antivirus, account compromise, or device-cleaning claim until a genuine supported security engine exists.
- [ ] Clear escalation advice is provided when a risk indicator is found.

## Gate C — Privacy, platform policy, and engineering
- [ ] YouTube API review outcome received and assessed before Google/YouTube outreach or any related production change.
- [ ] YouTube API data retention and deletion requirements implemented and documented.
- [ ] Contact details, privacy policy, terms, cookies, and user deletion/revocation flows reviewed.
- [ ] API keys remain server-side; secret scanning and dependency review pass.
- [ ] Local media processing and any network transfer are accurately disclosed.
- [ ] Android permissions are minimized and justified.
- [ ] Dependency/SBOM, license review, and vulnerability scan documented.
- [ ] Independent security review or scoped penetration test completed before enterprise security claims.

## Gate D — Buyer / partner evidence pack
- [ ] Two-minute product demo recorded from the real current build.
- [ ] Architecture diagram shows client, API, data sources, local processing, trust boundaries, and no-upload paths.
- [ ] Test report includes device/build identifiers, test cases, results, defects, and limitations.
- [ ] One-page product overview and one-page founder profile finalized.
- [ ] IP ownership, repository history, third-party licenses, domains, trademarks, and contributor rights reviewed.
- [ ] Product roadmap separates shipped, tested, in-progress, and proposed features.
- [ ] Acquisition brief explains strategic value, integration options, assets included, and preferred full acquisition.
- [ ] Partnership/licensing alternative and scope are prepared.
- [ ] No valuation figure is stated without a defensible valuation model and evidence.

## Gate E — Outreach authorization
- [ ] YouTube response reviewed; Google/YouTube outreach approved separately.
- [ ] Target ranking refreshed using current company product and contact information.
- [ ] One tailored email and one non-confidential overview approved per company.
- [ ] Founder explicitly approves every recipient and send action.
- [ ] No APK, source code, keys, user data, or confidential technical details sent in first contact.

## Current evidence snapshot (19 December 2026)
- Android integration PR #63: draft, open; GitHub Actions run #50465412594 passed tests, APK build, manifest/package check, signer comparison, and artifact upload. Standard preview artifact #17300691775 is internal only.
- Side-by-side phone-test PR #64: draft, open; GitHub Actions run #50465791276 passed and produced package `com.virifixo.mobile.safetytest` (`VIRIFIXO Safety Test`). Artifact #17300802717 is intended to install alongside the existing app without replacing it.
- Backend Web Risk adapter PR #65: draft, open; run #50466380262 passed **59/59 tests**. Adapter is disabled without `GOOGLE_WEBRISK_API_KEY`; no live provider call, billing, or deployment occurred. Consent UI and privacy disclosure are not yet built.
- Base SafeLink PR #57: draft, open, CI successful.
- OpenAI TrustCheck and acquisition strategy PR #62: draft, open; docs/schema and internal English outreach drafts only.
- The Android APK contains the optional pre-playback report UI and share/copy/save controls in its bundled web assets. This is a build-content check, not a physical-device acceptance test.
- YouTube playback is available for a valid video URL without requiring a report, warning acknowledgement, or additional confirmation; the report is optional and advisory.
- The APK signer matches the configured CI keystore. The separate test package ID avoids replacing the existing app, but the physical-device installation and workflow have not yet been performed.
- No full antivirus, file malware scanning, account-compromise detection, or universal AI-media detection is connected.
- No physical-device acceptance test for the newly added report has been completed.
- No external outreach has been sent.
- English first-contact drafts and an official contact-route register are prepared in PR #62; no form or email has been submitted.

**Completion rule:** Do not call VIRIFIXO buyer-ready until Gates A–D are evidenced. Gate E requires explicit approval immediately before sending.
