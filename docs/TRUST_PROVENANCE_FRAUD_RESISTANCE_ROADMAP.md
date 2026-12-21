# VIRIFIXO Trust, Provenance & Fraud-Resistance Roadmap

**Status:** Draft planning document — not an implementation claim  
**Prepared:** 2026-12-21  
**Branch:** `docs/trust-and-provenance-roadmap-2026-12-21`

## 1. Product direction

Position VIRIFIXO as an independent, evidence-led media and link review layer that helps people and organizations make safer decisions about digital content.

The product should not promise to identify every fake, prove that a person is a criminal, or guarantee that a file or URL is safe. It should explain:
- what signal was actually checked;
- which source produced the signal;
- what the result means and does not mean;
- what remains unknown or untested;
- what a user should do next.

**Core principle:** assess the content, file, URL, and available evidence — do not publish accusations about a person or channel based on automated indicators.

## 2. Strategic opportunity

Organizations face a connected set of risks:
- AI-generated or altered images, audio, and video used out of context;
- impersonation of brands, executives, creators, and public figures;
- phishing links, deceptive redirects, malicious QR destinations, and unsafe downloads;
- manipulated evidence and misinformation spreading faster than manual review;
- weak provenance after media is compressed, cropped, reposted, or stripped of metadata.

VIRIFIXO can aim to combine platform metadata, local file inspection, standards-based provenance, link-risk indicators, and human-review guidance in one transparent report.

This is a potential product opportunity, not proof of market demand. Validate it with interviews and repeatable pilots before making commercial claims.

## 3. Proposed evidence layers

### Layer A — Media file inspection (local-first)
- Record file type, size, dimensions, duration, codec/container details where available, and SHA-256.
- Extract available EXIF and embedded metadata without treating it as proof of authenticity.
- Sample video frames and show which timestamps were sampled.
- Keep original files unchanged and record whether any transformation occurred.
- Clearly distinguish technical inspection from AI-generation or manipulation detection.

### Layer B — Content provenance signals (future adapter)
Evaluate standards and provider-supported signals through separate, replaceable adapters:
- C2PA / Content Credentials manifest parsing and signature validation.
- Provider-specific provenance checks where access is authorized and terms permit.
- OpenAI Content Provenance API as one possible adapter for supported images, audio, and PDFs, subject to account access, service terms, privacy review, and cost approval.
- Future adapters for other providers only when documented APIs and permissions exist.

Important interpretation rules:
- A detected, trusted signal is evidence of a supported provenance claim, not a complete history of the file.
- A not-detected result is not proof that content is human-created.
- Metadata may be removed by screenshots, editing, conversion, or compression.
- A provider-specific checker is not a universal AI detector.
- Never infer a creator's identity, account, prompt, or intent from a provenance signal.

### Layer C — Visual and audio manipulation research (not yet available)
Before claiming detection, select candidate models and evaluate them on a documented dataset containing:
- genuine camera images and videos;
- AI-generated images and videos from multiple providers;
- edited and composite media;
- screenshots, recompressed files, crops, and resized versions;
- benign difficult cases likely to trigger false positives.

Measure precision, recall, false-positive rate, false-negative rate, performance by file type, and robustness to transformations. Keep model/version, dataset provenance, and evaluation date in the report. If confidence is weak or models disagree, return **INCONCLUSIVE — HUMAN REVIEW REQUIRED**.

### Layer D — Link and QR safety
A staged implementation should progress from safe local parsing to optional authorized reputation integrations:
1. Parse URL structure and scheme.
2. Detect look-alike / punycode, user-info confusion, suspicious IP literals, unusual ports, and redirect-like parameters.
3. Decode QR content without opening its destination.
4. Add DNS, redirect, reputation, and threat-intelligence checks only through approved services with explicit privacy disclosure and safe network controls.
5. Never auto-open, execute, download, or submit credentials to a destination during analysis.

A local pattern review is not a malware scan, live reputation lookup, or guarantee of safety.

### Layer E — Platform and account context
- Use public platform metadata only within each platform's terms and retention rules.
- Do not claim account compromise detection unless a platform-authorized security signal exists.
- Do not equate a channel name, avatar, or public metadata with verified real-world identity.
- Preserve source, retrieval time, and API limitations.

## 4. The report users and evaluators should trust

Every report should include:
1. Verification Summary
2. Media / URL Identity
3. File and Metadata Details
4. Provenance Signals
5. Visual / Audio Analysis
6. Link and QR Safety
7. Warnings and Unknowns
8. Evidence and Hashes
9. Recommendations
10. Inspection Details

For every check, use one of:
- **DETECTED** — a specified supported signal was found;
- **NOT DETECTED** — the specified signal was not found (not proof of absence);
- **NOT CHECKED** — the check was not run;
- **NOT SUPPORTED** — this file type or signal is outside scope;
- **INCONCLUSIVE** — evidence is insufficient or conflicting;
- **ERROR** — the check failed and no result should be inferred.

Avoid a single green “safe/authentic” verdict. Use separate, explainable dimensions and an overall **PARTIAL REVIEW** or **HUMAN REVIEW REQUIRED** state when appropriate.

## 5. Security, privacy, and abuse prevention

- Local-first processing by default for user media.
- Before any third-party upload or lookup, show what is sent, to whom, why, retention terms, and obtain explicit consent.
- Keep API keys server-side in approved secret storage; never put secrets in web/mobile bundles or Git.
- Use file-size/type limits, MIME sniffing, safe parsers, timeouts, rate limits, and isolated processing for untrusted files.
- Treat uploaded files, QR payloads, URLs, and extracted text as untrusted data.
- Do not fetch arbitrary URLs from the server without SSRF protections, DNS/IP validation, redirect limits, and egress controls.
- Do not open links automatically or execute file content.
- Store minimal data; define retention/deletion controls before any cloud evidence vault is built.
- Provide an appeal/correction path and human review for high-impact decisions.
- Never publicly label an individual as a fraudster based solely on a model or heuristic.

## 6. Commercial value hypothesis

Potential value drivers to test:
- A repeatable workflow for trust-and-safety teams, newsrooms, marketplaces, creator platforms, and enterprise security teams.
- Evidence reports that reduce manual triage time and improve consistency.
- An embeddable SDK/API or review workflow, if customers demonstrate demand.
- Enterprise controls, audit trails, privacy options, and service-level commitments after the product is proven.
- Partnerships with provenance, security, and media platforms rather than attempting to replace their systems.

Measure business value with pilot metrics:
- median review time saved;
- proportion of cases correctly routed to human review;
- false-positive and false-negative rates;
- URL/QR warning precision;
- repeat usage and reviewer agreement;
- willingness to pay and renewal intent;
- integration time and support burden.

Do not use stock-price promises, inflated market-size claims, or unsupported detection claims in the pitch.

## 7. Suggested staged delivery

| Stage | Deliverable | Exit gate |
|---|---|---|
| 0 — Current baseline | Honest ten-section report, existing YouTube metadata workflow, local file/URL handling disclosures | Current behavior documented; no unsupported claims |
| 1 — Evidence foundation | File hashes, immutable originals, timestamped evidence manifest, reproducible fixtures | Regression tests and evidence export verified |
| 2 — Provenance adapter prototype | C2PA parser/validator and one authorized provider adapter | Valid/invalid/missing/tampered test fixtures; privacy and terms review |
| 3 — Link/QR hardening | Safe parser, QR extraction, redirect/DNS/reputation adapters behind explicit consent | SSRF, redirect, private-IP, timeout, and false-positive tests |
| 4 — Detector evaluation | Benchmark candidate image/video/audio models | Published evaluation with error rates; no release until thresholds are met |
| 5 — Pilot package | Reviewer dashboard, audit log, API/SDK design, admin controls | At least two supervised pilots and measurable user value |
| 6 — Commercial readiness | Pricing, support, security review, legal/licensing review, deployment and continuity plan | Due diligence package complete |

## 8. Immediate preparation priorities

1. Finish and verify the current Android Smart Report Center; resolve CI failures before considering any APK.
2. Keep the company demonstration test matrix and create clearly labeled, permission-cleared media fixtures.
3. Define an evidence manifest schema (file hash, source, timestamp, tool/version, checks, results, limitations).
4. Prototype provenance parsing only on a separate development branch with synthetic/test fixtures; do not add a paid service or send real user files without approval.
5. Create an evaluation protocol for AI-generated and composite media before selecting or marketing a detector.
6. Keep production website, API, Cloudflare, Google Cloud, YouTube review settings, secrets, and billing unchanged until explicitly approved.

## 9. Non-goals and claims we must not make

Until implemented and independently evaluated, VIRIFIXO must not claim:
- it detects all AI-generated or manipulated media;
- it proves a video or image is genuine;
- it identifies or exposes criminals or fraudsters;
- it scans files for all viruses or malware;
- it detects hacked YouTube, WhatsApp, Facebook, or other accounts;
- it guarantees a link or QR destination is safe;
- it is affiliated with or endorsed by YouTube, Google, OpenAI, Meta, or another platform.

## 10. Reference material

- OpenAI Content Provenance API documentation: https://developers.openai.com/api/docs/guides/content-provenance
- C2PA specifications: https://c2pa.org/
- OpenAI company structure: https://openai.com/our-structure/

This document is a planning proposal. It does not mean any future integration, detector, security scanner, customer pilot, or partnership is already implemented or approved.
