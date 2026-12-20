# VIRIFIXO Evidence Passport — Feature Proposal

Status: proposal / design only. Not implemented. This branch does not change the public website, production API, YouTube API review configuration, or Android release.

## Product opportunity

Move beyond a one-time "real or fake" verdict. Give newsrooms, insurers, platforms, trust-and-safety teams, and investigators a reproducible, privacy-conscious record of what was submitted, which checks ran, what each check found, and whether the evidence package changed afterward.

Working name: **VIRIFIXO Evidence Passport**.

This is not a claim that no competitor offers chain-of-custody or provenance features. Existing products cover parts of this space (including content credentials, watermark-based tracing, and lineage systems). The proposed differentiation is an accessible, cross-format, vendor-neutral *verification record and replay workflow* that combines local-first analysis, derivative comparison, explicit uncertainty, and exportable audit evidence.

## User outcome

A reviewer can receive a media file and produce a portable case package that another authorized reviewer can independently inspect and re-verify without trusting the original VIRIFIXO screen or a single AI score.

## Proposed workflow

1. **Create case:** assign a random case ID; record operator-entered context separately from machine findings.
2. **Fingerprint original:** calculate SHA-256; record file size, media type, and supported metadata. Never treat metadata alone as proof of authenticity.
3. **Run documented checks:** record tool name/version, timestamp, settings, input hash, output hash, status, limitations, and structured findings for every check.
4. **Compare derivatives:** allow additional files (for example, a screenshot, crop, resized copy, or recompressed copy) to be compared using exact hashes and perceptual/frame-level fingerprints. Report a possible relationship, not proof of common origin.
5. **Build evidence timeline:** append events for file intake, analysis, derivative comparison, reviewer notes, and export. Hash-link events so later edits are detectable. Clearly distinguish a tamper-evident local record from an independently trusted timestamp or external notarization.
6. **Export Evidence Passport:** portable JSON manifest plus human-readable PDF/HTML summary and QR code resolving to a local/offline verification view. Do not upload source media by default.
7. **Re-verify / replay:** a second reviewer can validate package hashes and rerun compatible checks, seeing tool/version differences and any non-reproducible outputs.

## Core report sections

- Case ID and evidence-item IDs
- Original SHA-256 and file properties
- Source URL / acquisition method (user-entered or automatically observed, clearly labelled)
- Metadata and C2PA/content-credential findings, including absent/invalid/unsupported states
- Image/video/audio checks actually performed
- Derivative relationship findings with method and confidence/limitations
- Timestamp and event log, with trust level stated
- Tool/model versions and reproducibility notes
- Reviewer notes kept separate from automated findings
- Clear verdict language: findings, uncertainty, and limitations; never a categorical "authentic" conclusion from one signal

## MVP scope

- Local-first case creation for image and video.
- SHA-256 fingerprints and structured metadata capture.
- Existing VIRIFIXO local image/video analysis results recorded in a versioned JSON schema.
- Five-frame video fingerprinting initially, with timestamps and frame hashes explicitly recorded.
- Append-only, hash-linked event log.
- Export/import and offline integrity verification of the package.
- A visible "not proof of truth/authenticity" limitation statement.

## Later enterprise tier

- Audio and synchronized audio/video analysis.
- Robust derivative matching across crop, resize, screenshot, recompression, and format conversion (benchmark before claiming coverage).
- API, webhooks, and integrations with case-management/SIEM platforms.
- Organization roles, approval workflow, retention policies, and private/on-prem deployment.
- Optional trusted timestamping or customer-controlled signing keys.
- Standards-aligned exports and documented validation tests.

## Why organizations may pay

Potential buyers are teams that incur investigation, fraud, licensing, compliance, or reputational costs: newsrooms and media archives, insurers, marketplaces, trust-and-safety teams, corporate security/legal teams, and digital-forensics providers. The paid value is workflow integration, auditability, scale, support, deployment controls, and repeatable evidence handling—not a promise that a detector is always right.

## Acceptance tests required before any launch claim

1. One-byte file modification is detected by package integrity verification.
2. Altering or deleting an event in the event chain is detected.
3. Re-importing an untouched package reproduces the same integrity result.
4. A screenshot/crop/recompression test set reports measured match performance and false matches; no unsupported "always traceable" claim.
5. Missing metadata/C2PA is reported as unknown/absent, never as proof of manipulation or authenticity.
6. Re-running a check with a different tool version is labelled as a new run, not silently substituted.
7. Source media remains local unless the user explicitly chooses an approved remote workflow.
8. PDF/JSON exports agree on case ID, hashes, event sequence, and findings.
9. Keyboard/accessibility and Arabic/English report tests.
10. No production YouTube API, public website, or review settings are changed by this feature branch.

## Competitive positioning and cautions

- C2PA/content credentials describe signed provenance assertions; they do not establish that depicted events are truthful.
- Watermarking and perceptual tracing products already address some derivative/repost scenarios. VIRIFIXO must benchmark against them rather than claim this capability is unprecedented.
- Chain-of-custody and lineage products exist. The differentiator to validate is a lightweight, vendor-neutral, replayable evidence package across VIRIFIXO's image/video checks, with local-first handling and transparent limitations.
- Do not market the output as court-admissible or legally certified without independent legal, forensic, and standards validation.

## Decision gate

Build a working prototype only after confirming the current app architecture and test fixtures. Keep it isolated from the YouTube API review and production until the user explicitly approves a release.