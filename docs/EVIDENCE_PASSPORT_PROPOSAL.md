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
6. **Capture account/source context:** record public account and post information that is directly observable or obtained through an authorized platform API. Keep account claims separate from verified media findings; see **Account & Source Intelligence** below.
7. **Export Evidence Passport:** portable JSON manifest plus human-readable PDF/HTML summary and QR code resolving to a local/offline verification view. Do not upload source media by default.
8. **Re-verify / replay:** a second reviewer can validate package hashes and rerun compatible checks, seeing tool/version differences and any non-reproducible outputs.

## Account & Source Intelligence (Facebook, WhatsApp, and future platforms)

### Purpose

Help a reviewer understand *which public account or business profile shared the item and what context is visible*, and compare that context with the submitted media and source URL. This is source-context documentation, not identity discovery, background investigation, or proof that the account owner created the media.

### Data that may be recorded

- **Facebook:** public Page/profile display name, public profile/Page URL or post URL, public username/page identifier when available, visible account type (such as Page), public post text and publication time when available, publicly displayed contact/business details, and a verification indicator only when its meaning and source can be reliably confirmed.
- **WhatsApp:** only the profile or business details actually visible to the user or supplied through an authorized WhatsApp Business integration, such as displayed profile/business name, business category and published contact details where available, and the shared message/media context voluntarily provided by the user. A normal WhatsApp share link or media file does not generally expose a sender's private account details to VIRIFIXO.
- **Other platforms:** add adapters only when an official, permitted API or user-provided public URL/data source supports the specific fields.

For every field, store its value, collection method, observation time, source URL/API reference where permitted, and one of these availability labels: `observed_publicly`, `provided_by_user`, `authorized_api`, `unavailable`, or `not_checked`. Do not silently infer missing fields.

### Account–Content Consistency Check

Present cautious indicators that can help a reviewer decide whether more investigation is needed:

- Does the post URL resolve to the account/page the user says is the source?
- Do the visible account name, post context, and supplied source description agree?
- Is the same media item associated with other supplied URLs or documented public posts?
- Are there visible signs that the account is an impersonation concern, a reposting account, or unrelated to the claimed source? These are review prompts, not automated accusations.
- Are publication dates, captions, and media metadata consistent, inconsistent, or simply unavailable?

Allowed result labels: **Context appears consistent**, **Mismatch needs review**, **Insufficient public information**, and **Not checked**. Explain which observations led to the label. Never convert a profile display name into a claim about a person's civil/legal identity, and never label an account fake solely because it is new, unverified, or has sparse public information.

### Privacy, platform, and safety boundaries

- Use public information, user-provided information, or data obtained through authorized platform APIs and integrations only.
- Do not bypass privacy settings, scrape behind login walls, enumerate private accounts, deanonymize users, or collect private phone numbers, addresses, contacts, or message history.
- Do not claim that WhatsApp account details can be extracted from an ordinary video link. WhatsApp Business integrations have separate permissions, eligibility, and data-access constraints.
- Respect platform terms, API permissions, rate limits, data minimization, retention/deletion requests, and applicable privacy law.
- Make the account-context module optional. The Evidence Passport must still work when no account data is available.

### Proposed report presentation

A distinct **Account & Source Context** section should show:
1. Platform and submitted public URL.
2. Public account/page display name and identifier, if available.
3. Post caption/context and visible publication time, if available.
4. Collection method and observation time for each field.
5. Account–content consistency result with supporting observations and limitations.
6. A clear note: **"This section documents public or user-provided account context. It does not verify the account holder's real-world identity or prove who created the media."**

## Core report sections

- Case ID and evidence-item IDs
- Original SHA-256 and file properties
- Source URL / acquisition method (user-entered or automatically observed, clearly labelled)
- Account & Source Context, when available, with collection provenance and privacy limitations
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
- Optional manual entry of public Facebook/WhatsApp source URL and visible account/post context, with field-level provenance labels. No platform scraping or private-data extraction in MVP.
- Export/import and offline integrity verification of the package.
- A visible "not proof of truth/authenticity" limitation statement.

## Later enterprise tier

- Official, permissioned platform API connectors where access is approved and commercially viable.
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
10. Account-context fields retain their source, collection method, observation time, and availability label.
11. No private WhatsApp/Facebook data is requested, inferred, or accessed; missing fields remain unavailable.
12. Account–content consistency labels are explainable and never assert a real-world identity or definitive fraud finding.
13. No production YouTube API, public website, or review settings are changed by this feature branch.

## Competitive positioning and cautions

- C2PA/content credentials describe signed provenance assertions; they do not establish that depicted events are truthful.
- Watermarking and perceptual tracing products already address some derivative/repost scenarios. VIRIFIXO must benchmark against them rather than claim this capability is unprecedented.
- Chain-of-custody and lineage products exist. The differentiator to validate is a lightweight, vendor-neutral, replayable evidence package across VIRIFIXO's image/video checks, with local-first handling and transparent limitations.
- Social platforms already expose different levels of account information. The proposed value is preserving exactly what was observable, how it was obtained, and how it relates (or does not relate) to the media—not promising access to hidden account data.
- Do not market the output as court-admissible or legally certified without independent legal, forensic, and standards validation.

## Decision gate

Build a working prototype only after confirming the current app architecture and test fixtures. Keep it isolated from the YouTube API review and production until the user explicitly approves a release.
