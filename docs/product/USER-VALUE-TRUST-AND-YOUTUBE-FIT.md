# VIRIFIXO — User Value, Trust Decisions, and YouTube Fit

**Status:** Product and engineering specification; not a claim that all listed capabilities exist.
**Scope:** Isolated Android preparation branch only. No public release, production service change, YouTube API review change, or new paid provider is authorized by this document.

## 1. The user's reason to open VIRIFIXO

A user should open VIRIFIXO before playback when a video link, creator, claim, or destination makes them uncertain. The product promise is:

> Review the available evidence about a video link, its publisher context, and the media itself before you decide to open it.

VIRIFIXO is a decision-support layer, not a guarantee that a person, channel, video, or website is safe. It must never imply that a low-risk or incomplete result proves honesty, authenticity, or absence of malware.

## 2. The questions the report must answer

1. **Is this link suspicious?** Inspect URL structure, deceptive spelling, credentials, unusual destinations, redirect parameters, shortened-link uncertainty, and—only after an approved provider is integrated—domain reputation, DNS, certificates, redirects, and threat intelligence.
2. **Who published it?** Show public channel/video metadata, channel identity signals, account age or history only when reliably available, and mismatches between the claimed identity and available evidence. A channel name or channel ID does not establish the real-world identity of its operator.
3. **Does the content appear manipulated?** Analyze media only through tested methods: provenance credentials where present, metadata, frame/audio consistency, reverse-search matches where rights and provider terms permit, and calibrated manipulation/AI-origin classifiers. Absence of a provenance credential is not proof of fabrication; a detector result is not proof by itself.
4. **What should I do?** Present evidence, limitations, and a proportionate next step. The user—not VIRIFIXO—chooses whether to play, leave, or report.

## 3. Report design: evidence before score

Do not collapse every dimension into one unexplained trust percentage. A single score can hide a severe warning or falsely reassure users when important checks were unavailable.

Use four distinct sections:
- **Link and destination**
- **Publisher and channel context**
- **Media integrity and AI-origin indicators**
- **Checks not completed / privacy and data handling**

Each individual check has one of these states:
- **WARNING** — a specific adverse indicator was found; show the evidence and source.
- **NO INDICATOR FOUND** — the named check ran and did not find its defined indicators; explicitly state that this is not proof of safety.
- **NOT CHECKED** — no provider or method was run.
- **UNAVAILABLE / ERROR** — the check could not complete, timed out, or returned unusable data.

Every external intelligence finding must include provider, retrieval time, relevant evidence, and freshness/coverage limitations. Never silently convert NOT CHECKED, ERROR, or stale data into a clean result.

## 4. User journey

1. User pastes a YouTube URL or scans a QR code.
2. VIRIFIXO validates the input and explains which data, if any, will leave the device.
3. The user may optionally run a pre-playback report; it performs only the checks actually available.
4. The report explains warning signals and unverified claims in plain Arabic or English. It is not required to watch the video.
5. Playback remains a separate, explicit user action. A valid video can be played without completing a report; no automatic playback and no additional confirmation gate.
6. If a user proceeds, the app uses the YouTube player; it does not claim to sandbox or antivirus-scan YouTube's hosted video stream.
7. Users can copy/share a concise report with a timestamp and evidence references, without exposing private local files.

The report must distinguish a YouTube-hosted video from external links in its description, comments, QR codes, and creator promotions. These external destinations can create different risks from simply viewing the hosted video.

## 5. How this benefits YouTube

VIRIFIXO should be positioned as an independent, complementary pre-viewing trust and context layer—not as a YouTube product, endorsement, replacement, or claim that YouTube itself is unsafe.

Potential platform value, subject to validation:
- Helps users recognize suspicious external destinations and impersonation patterns.
- Gives users clearer context about publishers and media provenance.
- Encourages informed choices without automatically blocking legitimate content or conditioning playback on an extra check.
- Can create structured, user-visible evidence that helps users understand why a warning appeared.
- May reduce harmful off-platform journeys and confusion around synthetic or manipulated media.

Do not claim reduced fraud, increased trust, improved retention, or lower abuse until measured in a controlled study. A future YouTube-facing evaluation should propose measurable outcomes: warning precision, false-positive rate, user comprehension, decision quality, latency, privacy impact, and accessibility in Arabic/English.

## 6. Privacy, safety, and platform boundaries

- Prefer on-device analysis for local files and basic URL syntax.
- Before any server or third-party reputation lookup, disclose exactly what URL/domain data is transmitted, to whom, and why; obtain required consent.
- Do not upload private images/videos or inspect user files remotely without explicit informed consent.
- Do not collect Google credentials, YouTube cookies, or account passwords.
- Use official APIs and providers within their terms; do not scrape private account data or bypass platform controls.
- Do not state that channel compromise has been detected from public metadata alone.
- Do not say a YouTube video contains a virus merely because the URL is suspicious. Explain the distinction between hosted playback and external links/downloads.
- Maintain data minimization, short retention, deletion controls, provider auditability, and a clear independent-product disclaimer.

## 7. Delivery sequence and acceptance evidence

### Phase A — Honest pre-playback experience
- Report what is currently checked and not checked.
- Make the optional report available before the player in the screen layout, while keeping the Play button available for any valid video URL without requiring a metadata check or report.
- Test Arabic/English parity, stale responses, malformed links, server errors, timeouts, and mismatched video IDs.
- Test that a valid video can be played without a report, and that warnings remain visible without blocking the player.
- Acceptance evidence: CI logs, test cases, screenshots from supported devices, and a documented owner device test. Do not describe owner-reported acceptance as independent verification.

### Phase B — Real link intelligence
- Evaluate reputable threat-intelligence/reputation providers and their coverage, false-positive handling, privacy terms, rate limits, and costs.
- Start with domain reputation and safe redirect resolution in a controlled server-side component only after privacy and security review.
- Test benign, phishing, shortened, compromised, newly registered, parked, and unavailable destinations.
- Acceptance evidence: labeled test corpus, precision/recall, false-positive analysis, provider provenance, latency, and failure-safe behavior.

### Phase C — Publisher and impersonation context
- Define defensible signals available through permitted public APIs.
- Distinguish verified platform labels from VIRIFIXO's own heuristics.
- Avoid personal identity claims without authoritative evidence.
- Acceptance evidence: test cases for legitimate new creators, established creators, impersonation, name collisions, and unavailable metadata.

### Phase D — Media integrity and AI-origin research
- Evaluate provenance standards and detection methods against licensed, representative datasets.
- Include human-edited, compressed, cropped, screen-recorded, and mixed-origin content.
- Calibrate confidence, document model limitations, and test demographic/language/content bias where applicable.
- Acceptance evidence: independent evaluation, false-positive/negative rates, reproducible sample set, and clear abstention behavior.

### Phase E — Product/security readiness
- Threat model the app, API, dependencies, data flows, permissions, update/signing chain, and report integrity.
- Add dependency scanning, static analysis, secret scanning, API abuse/rate-limit tests, privacy review, and signed release verification.
- No public release, paid provider, production change, or YouTube outreach without separate approval.

## 8. Current capability boundary

At the time of this specification, the Android preview includes public YouTube metadata lookup, an embedded YouTube playback path, local URL-text heuristics, local JPEG EXIF reading, five-frame video sampling, and local QR payload checks. It does **not** yet provide a connected antivirus engine, live domain reputation/DNS/certificate/page scan, account-compromise verification, or validated AI-generated-media detection. These are roadmap items, not available features.
