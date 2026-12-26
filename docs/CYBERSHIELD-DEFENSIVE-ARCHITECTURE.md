# VIRIFIXO CyberShield — Defensive Product Architecture
## From media verification to user-facing cyber threat prevention

**Document status:** Product and engineering proposal  
**Branch:** `review/cybershield-defensive-roadmap`  
**Implementation status:** Architecture and backlog only. The capabilities below are not represented as implemented unless separately evidenced in the application.  
**Security posture:** Defensive analysis, user protection, incident triage, and threat intelligence. No exploit delivery, unauthorized device access, spyware deployment, or offensive tooling.

---

## 1. Strategic direction

VIRIFIXO should evolve into an independent **Media Verification & Cyber Threat Protection** platform.

The differentiator is the combination of two connected questions:

1. **Can I trust this media or source?** — video, image, account, origin, context, manipulation indicators, and provenance.
2. **Could interacting with this content put me, my account, or my device at risk?** — suspicious links, QR codes, impersonation, malicious downloads, unsafe account-linking prompts, and known compromise indicators.

This is a defensive response to documented threat patterns. Public research on Pegasus describes both link-based targeting and later zero-click exploitation of vulnerabilities in message/media processing. More recent Citizen Lab research documents spyware delivery through targeted advertising infrastructure. These findings mean a link-only scanner is insufficient; protection must combine content, destination, delivery-context, and device-evidence signals.

The commercial proposition is a user-protection and verification layer for platforms, newsrooms, telecom operators, enterprises, and high-risk organizations — not a claim that a browser application can detect every advanced spyware infection.

## 2. Research basis and lessons

The following public investigations inform the threat model:

- **Pegasus link-based targeting:** Citizen Lab documented targeted exploit links used to compromise mobile devices. Lesson: assess URLs, redirects, domain context, impersonation, and the message that delivered the link — while never opening the destination automatically.
  - https://citizenlab.ca/research/hide-and-seek-tracking-nso-groups-pegasus-spyware-to-operations-in-45-countries/
- **Zero-click media/message processing:** Citizen Lab documented FORCEDENTRY, an iMessage zero-click exploit involving image/PDF processing. Lesson: a user may be at risk even without tapping a link; a web link checker cannot rule this out.
  - https://citizenlab.ca/research/forcedentry-nso-group-imessage-zero-click-exploit-captured-in-the-wild/
- **Targeted-ad delivery:** Citizen Lab's AdFection research describes targeted advertising infrastructure abused to deliver spyware. Lesson: suspicious advertising, redirects, tracking infrastructure, and ad-tech abuse belong in threat intelligence; a static URL check cannot observe every ad impression or exploit chain.
  - https://citizenlab.ca/research/how-discover-tech-turned-targeted-ads-into-a-pipeline-for-spyware/
- **Forensic detection limits:** Amnesty Security Lab's Pegasus investigations demonstrate the value of device-level forensic evidence. Lesson: mobile compromise triage requires suitable device artifacts and specialist analysis, not just a web page scan.
  - https://securitylab.amnesty.org/latest/2023/12/pegasus-zero-click-exploit-threatens-journalists-in-india/
- **Mobile Verification Toolkit:** MVT is a defensive forensic tool for examining device backups and artifacts for known traces. Lesson: consider a guided, consent-based workflow or specialist referral; do not claim that VIRIFIXO's browser can perform MVT-equivalent device forensics.
  - https://github.com/mvt-project/mvt
- **Known-indicator limitations:** Public indicators can be incomplete and can produce false positives/negatives. Lesson: every result needs evidence, confidence, coverage date, and a clear limitation statement.
  - https://2026.www.privacyguides.org/he/device-integrity/

## 3. Product modules

### A. SafeLink — link and redirect risk analysis

**User input:** pasted URL, QR-decoded URL, or a link copied from a message.  
**Proposed analysis:**
- Parse and canonicalize URL safely without navigating to it.
- Detect lookalike domains, Unicode/punycode tricks, deceptive subdomains, suspicious ports, embedded credentials, unusual schemes, and misleading URL text.
- Inspect redirect chains only through a hardened, isolated server-side fetch service with strict egress controls, DNS/IP validation, redirect caps, timeouts, content-size caps, and private-network protections.
- Check domain age/reputation and known phishing/malware indicators through licensed or public threat-intelligence sources.
- Identify shortened links and show the final destination only when safely resolved.
- Flag download, credential-collection, fake login, remote configuration, and device-linking patterns when evidence supports the classification.
- Never automatically open the destination, download a file, execute content, or submit user credentials.

**Privacy rule:** local parsing first. Do not send full URLs containing tokens, reset codes, private document identifiers, or personal query strings to third-party reputation providers. Strip or redact sensitive parameters where feasible, and require explicit consent before external lookups.

### B. MediaGuard — image, video, document, and attachment inspection

Build on the existing local browser media workflow:
- Preserve local preview and local metadata extraction.
- Identify file type from content signatures, not just extension or MIME label.
- Flag mismatches, malformed containers, unusual metadata, embedded links, suspicious QR codes, and known malicious hashes where appropriate.
- Generate safe thumbnails and video frames using constrained decoders and resource limits.
- Keep active content, macros, scripts, and embedded objects inert; do not execute or render untrusted active content in the main application origin.
- Provide a controlled server-side sandbox only if later approved and independently threat-modelled.

**Important limitation:** static inspection cannot prove that a media file is safe. A zero-click exploit may target a vulnerability in the software that parses or previews the file. The app must not promise “safe” based only on a clean static scan.

### C. QR & Device-Linking Shield

- Decode QR codes locally where practical and reveal the decoded destination before opening.
- Classify QR content: website, app deep link, Wi-Fi profile, contact card, payment destination, or device-pairing/login link.
- Detect known risky patterns such as unexpected messaging-app device linking, account pairing, or login handoff requests.
- Explain the consequence before the user continues.
- Do not automatically open deep links, approve pairing, or complete a device-linking action.
- Support user-submitted screenshots of QR codes and messages.

### D. Impersonation & Social Engineering Shield

- Compare sender/domain/app identity claims with the actual destination and known official domains.
- Detect urgency, impersonation, fake support, payment redirection, account recovery lures, fake security alerts, and suspicious job/investment offers as risk indicators.
- Provide explainable reasons and safer next steps, not just a single opaque score.
- Treat language models as a supporting classifier, not as the sole security verdict.

### E. Threat Intelligence & Campaign Correlation

- Maintain a curated, timestamped set of domains, URLs, file hashes, certificates, infrastructure indicators, and campaign labels from reputable sources and licensed feeds.
- Record source, first-seen/last-seen, confidence, expiry, and permitted use.
- Deduplicate and validate indicators; prevent untrusted user submissions from poisoning shared intelligence.
- Use signed feed updates, provenance, audit logs, and rollback.
- Separate public indicators from restricted/licensed intelligence.
- Include targeted-ad abuse and spyware campaign indicators only where supported by credible research.

### F. Device Exposure & Forensic Triage

This must be a distinct, carefully scoped module:
- Explain device security posture using user-provided OS/version details and official vendor security guidance.
- Provide update, account-security, Lockdown Mode, and incident-preservation guidance appropriate to the device and risk.
- Offer an optional guided export/analysis path for supported diagnostic artifacts or backups, only with explicit user consent and local processing where practical.
- Evaluate integration with established defensive tools such as MVT rather than reinventing specialist forensic methods.
- Provide a referral pathway for high-risk users to qualified incident responders or specialist labs.

**Hard boundary:** a normal website cannot silently inspect iOS/Android system internals, enumerate all installed apps, inspect private message databases, or reliably detect sophisticated zero-click spyware. Do not claim device-clean status from URL scans, public indicators, or a limited artifact check. Never ask users to jailbreak/root a device as a routine workflow.

### G. Incident Response Guide

If a user suspects compromise:
1. Avoid clicking the suspicious link or opening the attachment again.
2. Preserve the message, sender, URL, timestamps, and screenshots without forwarding the malicious file to others.
3. Use a separate trusted device to secure primary email and important accounts; enable strong multifactor authentication and review active sessions.
4. Update the device and apps using official vendor channels.
5. For high-risk targeting, avoid factory-resetting or deleting evidence before specialist advice; seek qualified forensic support.
6. Explain that a scan with no finding does not prove the device is uncompromised.

---

## 4. Unified result model

Every analysis should produce a structured result with:

- **Finding:** what was observed.
- **Evidence:** exact indicator or artifact supporting it.
- **Source:** where the evidence came from.
- **Confidence:** confidence in this specific finding, not a universal safety score.
- **Coverage:** what was and was not inspected.
- **Timestamp:** analysis time and intelligence-feed version.
- **Severity:** informational, low, medium, high, or critical — with documented criteria.
- **Recommended action:** practical, proportionate next step.
- **Limitations:** explicit uncertainty and false-positive/false-negative risk.

Avoid a single green “safe” verdict. Preferred outcomes:
- No known risk indicators observed in the checks performed.
- Suspicious indicators found — review before interacting.
- High-risk indicators found — do not open or install; follow response guidance.
- Inconclusive — insufficient evidence or unsupported file/resource.

A “no indicators found” result must never be worded as “device is clean” or “link is guaranteed safe.”

## 5. Architecture and trust boundaries

Recommended logical services:

1. **Client inspection layer:** URL parsing, QR decoding, file signatures, local metadata, consent, and report rendering.
2. **API gateway:** authentication where needed, rate limits, schema validation, abuse prevention, and request IDs.
3. **Isolated URL inspection worker:** separate network boundary, no access to internal services, strict DNS/IP egress policy, redirect and resource limits.
4. **File analysis worker:** disposable, patched, sandboxed environment with no production secrets and no unrestricted network access.
5. **Threat intelligence service:** normalized indicators, provenance, licensing metadata, freshness, confidence, and signed updates.
6. **Policy/risk engine:** transparent rules and evidence aggregation; model outputs are advisory.
7. **Report service:** downloadable evidence report with timestamps, sources, limitations, and an audit trail.
8. **Enterprise integration API:** tenant isolation, role-based access, retention controls, and auditable usage.

### Non-negotiable security controls

- Never fetch arbitrary URLs from the main API process.
- Defend against SSRF, DNS rebinding, private/link-local IP ranges, redirect abuse, decompression bombs, oversized files, parser exploits, and resource exhaustion.
- No automatic execution of uploaded files or scripts.
- No secrets in client bundles, URLs, logs, reports, or analytics.
- Encrypt sensitive data in transit and at rest; minimize retention and offer deletion controls.
- Require explicit user consent for file upload, external reputation lookup, or device-artifact processing.
- Keep test, staging, and production credentials and infrastructure isolated.
- Maintain dependency scanning, security tests, incident response, and independent penetration testing before commercial release.

## 6. Product tiers and monetization

### Individual / public
- Basic link and QR inspection.
- Basic image/video/file metadata review.
- Clear explanations and safety guidance.
- Limited history and downloadable report.

### Professional
- Higher usage limits.
- Detailed evidence reports and case folders.
- Team collaboration and export controls.
- More extensive threat-intelligence lookups, subject to licensing.

### Enterprise / newsroom / telecom
- API and bulk analysis.
- Brand and impersonation monitoring.
- Campaign correlation and alerting.
- Tenant administration, audit logs, retention controls, and service-level support.
- Custom integrations and analyst review workflows.

### Platform partnership / licensing
Potential model for YouTube or another platform:
- Per-check API pricing, volume tiers, or annual platform license.
- Optional enterprise support and custom threat-intelligence integrations.
- Clear separation between platform-provided metadata and VIRIFIXO's independent analysis.
- No exclusivity, endorsement, or guaranteed revenue assumptions without a signed agreement.

Pricing must be researched after technical scope, feed licensing, infrastructure, legal obligations, and support requirements are known. Do not insert speculative prices in an investor or buyer pack.

## 7. Delivery roadmap and acceptance gates

### Phase 0 — Product and threat-model definition
- Confirm user stories, abuse cases, privacy model, legal constraints, and threat taxonomy.
- Define safe fetch and file-analysis boundaries.
- Establish test corpus and expected results.
- No production changes.

**Exit gate:** reviewed architecture, data-flow diagrams, risk register, and acceptance criteria.

### Phase 1 — SafeLink MVP
- Local URL parser and canonicalizer.
- Lookalike-domain and suspicious-scheme checks.
- Reputation adapter behind consent and privacy controls.
- Safe isolated redirect resolver only after SSRF controls are tested.
- Explainable report and regression corpus.

**Exit gate:** unit, integration, SSRF, redirect, privacy, and negative tests pass; staging evidence collected.

### Phase 2 — QR & MediaGuard
- Local QR decode and preview.
- File-signature and metadata inspection.
- Safe static checks and resource limits.
- No execution of active content.

**Exit gate:** malicious/malformed test corpus, resource-exhaustion tests, local-processing evidence, and false-positive review.

### Phase 3 — Threat intelligence & impersonation
- Curated feed ingestion, signatures, provenance, freshness, and expiry.
- Sender/domain mismatch and impersonation rules.
- Campaign correlation with analyst review.

**Exit gate:** feed licensing confirmed, poisoning controls tested, and every finding traceable to evidence.

### Phase 4 — Device triage
- Device-specific guidance and secure evidence intake.
- Evaluate MVT integration and specialist workflows.
- No claim of comprehensive mobile scanning.

**Exit gate:** independent mobile-forensics review, privacy/legal approval, and validated supported-artifact matrix.

### Phase 5 — Enterprise and platform integrations
- Multi-tenant API, quotas, audit logs, retention, reporting, and service operations.
- YouTube/partner-specific handoff only after written approval and technical specification.

**Exit gate:** partner approval, security review, service-level design, incident response, and release authorization.

---

## 8. What VIRIFIXO should not claim

Until supported by validated implementation and independent evidence, do not claim:
- “Detects Pegasus” or “detects all spyware.”
- “Prevents zero-click attacks.”
- “Guarantees every link/video/file is safe.”
- “Scans the entire phone” from a browser.
- “Removes spyware” or “cleans an infected device.”
- “Identifies the attacker” based on an IP address or a single indicator.
- “Proves a video is fake/real” from metadata alone.

Preferred wording: **“VIRIFIXO checks for known and observable risk indicators within the scope of the analysis and explains the evidence, coverage, and limitations.”**

## 9. Commercial positioning

**Proposed category:** Independent Media Verification & Cyber Threat Intelligence Platform.

**Core value:** A platform can offer users one place to review media credibility and inspect suspicious links, QR codes, attachments, and impersonation attempts — with explainable evidence and clear limits.

**Why a platform might pay:** API integration, reduced user exposure to phishing and impersonation, richer trust/safety workflows, enterprise reporting, and access to curated threat intelligence. These are potential value propositions to validate with buyers, not proven outcomes or guaranteed savings.

## 10. Public research references

- Citizen Lab — Pegasus tracking and exploit links: https://citizenlab.ca/research/hide-and-seek-tracking-nso-groups-pegasus-spyware-to-operations-in-45-countries/
- Citizen Lab — FORCEDENTRY zero-click exploit: https://citizenlab.ca/research/forcedentry-nso-group-imessage-zero-click-exploit-captured-in-the-wild/
- Citizen Lab — AdFection targeted-ad spyware delivery: https://citizenlab.ca/research/how-discover-tech-turned-targeted-ads-into-a-pipeline-for-spyware/
- Amnesty International Security Lab — Pegasus zero-click investigation: https://securitylab.amnesty.org/latest/2023/12/pegasus-zero-click-exploit-threatens-journalists-in-india/
- Amnesty International Security Lab — Pegasus technical explainer (2026): https://securitylab.amnesty.org/latest/2026/07/inside-pegasus-the-evolution-of-the-worlds-most-notorious-spyware/
- Mobile Verification Toolkit: https://github.com/mvt-project/mvt
- Privacy Guides — Device integrity and forensic limitations: https://2026.www.privacyguides.org/he/device-integrity/

---

**Release rule:** This document is a proposal. It authorizes no deployment, external data sharing, third-party feed subscription, paid service, or production modification. Each implementation phase requires review, testing, and separate release approval.
