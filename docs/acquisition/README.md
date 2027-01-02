# VIRIFIXO — Acquisition Technical Dossier

**Document status:** Internal working pack; not an offer and not sent to any company.  
**Snapshot date:** 2 January 2027.  
**Project:** Independent media-verification product; no affiliation, endorsement, or approval by YouTube, Google, OpenAI, Microsoft, Meta, or Adobe is implied.

## Start here

0. [Live recheck — 2 January 2027](LIVE-RECHECK-2027-01-02.md) — latest independent website, Render service, API health, and readiness findings. The primary API health endpoint has recovered to `ready`; a live video and channel API test is still required before the YouTube demo is cleared.

1. [Technical due-diligence overview](TECHNICAL-DUE-DILIGENCE.md) — what exists, what can be tested, architecture, security boundaries, and known gaps.
2. [Buyer demonstration runbook](BUYER-DEMO-RUNBOOK.md) — a repeatable 15-minute hands-on evaluation.
3. [Evidence register](EVIDENCE-REGISTER.md) — repository branches, draft pull requests, CI results, and owner-reported device evidence.
4. [Watch Before You Trust product specification](WATCH-BEFORE-TRUST-PRODUCT-SPEC.md) — proposed pre-viewing workflow, evidence standards, playback safeguards, report categories, privacy boundaries, and acceptance criteria.

## Buyer-facing entry points

- **Public demo:** https://ashrafhanfy1988-svg.github.io/virifixo/public/
- **Source repository:** https://github.com/ashrafhanfy1988-svg/virifixo
- **API health endpoint:** https://virifixo-1.onrender.com/health
- **API verification endpoint:** `POST https://virifixo-1.onrender.com/api/verify`

**Latest check (2 January 2027):** `https://virifixo-1.onrender.com/health` initially returned HTTP 503 and later returned `ok: true`, `status: ready`, version 5.5. This is a health/configuration pass only; no live video or channel verification request has yet been recorded.

**Important:** This is a working dossier index, not a completed or access-controlled buyer data room. The public demo link above is the canonical /public/ page; the repository root README currently points to an older 5.5 page.

## Accuracy rule

This pack deliberately separates:
- **Current public product** — the deployed GitHub Pages site and Render API.
- **Preview / development work** — Android builds and isolated draft branches.
- **Proposed work** — concepts such as Evidence Vault, enterprise case management, malware reputation integrations, and advanced forensic detection.

Only functionality labelled current and supported by a reproducible test should be represented as available. CI success is not proof of production deployment or physical-device behavior.

## Current Android report candidate (2 January 2027)

- Consolidated candidate: [draft PR #154](https://github.com/ashrafhanfy1988-svg/virifixo/pull/154), Android 1.2.3 / versionCode 6. Latest source-changing build [run #1280](https://github.com/ashrafhanfy1988-svg/virifixo/actions/runs/53262235219) passed 107 Node tests and 12 C2PA tests with zero failures. APK SHA-256: `87faf96f7e47a10baf3e3746e743aedaf498a33c460442a9b8bfc52529a15075`.
- [C2PA runtime run #49](https://github.com/ashrafhanfy1988-svg/virifixo/actions/runs/53262655977) passed four official fixtures, five report-isolation races, and first-screen report UI tests for local image, SafeLink, QR decode-only, malware/intrusion statuses, and Arabic/English display.
- The report visibly distinguishes image/video content, AI/deepfake, viruses/malware, link/QR/phishing, hacker/account/device intrusion, and source/publisher checks. A decoded QR without a SafeLink review explicitly says its destination was not checked.
- No antivirus engine, validated AI/deepfake detector, or device/account intrusion monitor is integrated. These statuses remain NOT SCANNED / NOT VERIFIED / NOT CHECKED. SafeLink and QR are limited local heuristics, not a guarantee of safety.
- Physical Galaxy A16 acceptance for 1.2.3, C2PA on-device behavior, PDF Save/reopen, and Arabic/English pagination remain outstanding. The owner-reported 1.2.0 tests do not certify 1.2.3.

See the [buyer one-pager draft](BUYER-ONE-PAGER-DRAFT.md) and [recipient matrix draft](OUTREACH-RECIPIENT-MATRIX-DRAFT.md). Both are internal drafts only. No company outreach or file delivery has been authorized or performed.
