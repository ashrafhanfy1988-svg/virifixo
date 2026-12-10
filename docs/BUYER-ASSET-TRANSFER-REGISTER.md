# VIRIFIXO — Buyer Asset & Transfer Register

**Status:** Working diligence register — not a transfer certificate  
**Prepared:** 2026-12-10  
**Review branch:** `review/staging-api-isolation`  
**Current review PR:** [#7](https://github.com/ashrafhanfy1988-svg/virifixo/pull/7)  
**Scope:** Identify the assets, access rights, evidence and controlled handover steps that a buyer must verify before acquisition.

> This register deliberately does not contain passwords, API keys, recovery codes, private account identifiers, or other secrets. Repository presence and public URLs do not by themselves establish legal title, account ownership, or transferability.

## 1. Asset inventory and evidence status

| Asset / control area | Evidence currently observed | Status | Buyer diligence / transfer action |
|---|---|---|---|
| Source repository | Public GitHub repository: [ashrafhanfy1988-svg/virifixo](https://github.com/ashrafhanfy1988-svg/virifixo); default branch reported as `main`; review work is on separate review branches | Repository existence and visibility verified; legal title and contributor chain pending | Confirm owner identity, all contributors, commit history, outside contributions, account recovery and organization-transfer options. Export an immutable source snapshot and record the accepted commit SHA. |
| GitHub account / repository administration | Repository API showed administrative permission for the connected GitHub identity at inspection time | Access capability observed; account holder identity and independent ownership evidence not established here | Verify the seller controls the account and recovery methods. Prefer transfer of the repository to a buyer-controlled organization; require buyer admin access before seller access is removed. |
| GitHub Pages / public frontend | README and frontend refer to the GitHub Pages site; public repository contains root `index.html` and `public/index.html` | Site source exists; exact Pages publishing configuration and current deployment source not independently verified | Verify Pages settings, source branch/folder, custom domain setting, build/deployment history, DNS and TLS. Record the exact published commit and smoke-test all public routes. |
| Render API service | README identifies `https://virifixo-1.onrender.com`; `server.js` reads `YOUTUBE_API_KEY` and `VIRIFIXO_ENVIRONMENT`, `STAGING_ALLOWED_ORIGIN`, `VIRIFIXO_RATE_MAX_BUCKETS` | Service URL and configuration names observed in source/docs; Render account ownership, service configuration and current deployment not independently verified | Verify Render team/account ownership, service ID, connected repository/branch, build/start commands, region, instance plan, environment variables, logs, health, deploy history, custom domains and recovery. Transfer service or recreate under buyer account only under an approved migration plan. |
| YouTube Data API / Google Cloud project | Public review guide identifies Google Cloud project number `759531334926`; server calls YouTube Data API v3 using server-side `YOUTUBE_API_KEY` | Project number is documented; Cloud project ownership, IAM, billing, quota and credential control not verified | Verify project ownership and organization policy, YouTube Data API enablement, quota, billing, API restrictions, OAuth clients (if any), audit status and key rotation. Create a buyer-controlled credential and test before disabling the seller credential. Never place a key in the repository or handover document. |
| API credentials and secrets | Source references environment variable names only; no credential value is required in this register | Secret values intentionally not inspected or recorded | Inventory secret *names and purpose* in a secure vault, not in Git. Rotate/reissue credentials during handover, validate new credentials, then revoke old credentials. |
| Custom domain / DNS | No evidence in the inspected repository tree proves ownership or active configuration of `virifixo.com` | Not verified; do not count as a transferable asset yet | If the seller claims a domain, obtain registrar account evidence, registrant details, renewal status, DNS zone/export, nameserver control, certificate and transfer authorization. Otherwise exclude it from the acquisition asset list. |
| Cloudflare / CDN / security services | No repository evidence establishes current zone ownership or active configuration | Not verified | Confirm whether any Cloudflare zone, DNS, proxy, WAF, analytics, Workers, R2 or billing services are actually used. Transfer only verified resources and review all DNS/proxy settings. |
| Email and communications | Public privacy page lists a project contact email; this does not establish mailbox ownership or transferability | Contact route visible; mailbox ownership and transfer rights not verified | Treat the mailbox as a separate personal/business asset. Decide whether it is included, replaced with buyer-controlled contact details, or excluded. Do not exchange passwords; use provider-supported delegation or migration. |
| Legal / policy pages | Root and `public/` contain separate privacy and terms documents; public pages link to the `public/` versions | Files verified; legal sufficiency and consistency pending | Select the authoritative published versions, reconcile duplicates, confirm effective dates/contact details/data-flow claims, and obtain jurisdiction-specific legal review before buyer acceptance. |
| Brand / design / original materials | Brand name and visual design appear in HTML/CSS; no separate logo or design-source file was found in the inspected root/public listing | Embedded materials observed; provenance and exclusive ownership not proven | Collect original design/source files if they exist, identify creators and licenses, obtain written IP assignments/releases, and list any stock icons, fonts, illustrations or templates. |
| Third-party software / vendored library | `package.json` declares Express; lockfile contains resolved packages and licence metadata; `public/index.html` loads the self-hosted ExifReader 4.57.0 bundle from `public/vendor/`, with MPL-2.0 licence text retained alongside it | Preliminary dependency inventory; vendored library provenance match is documented, but legal review remains required | Review MPL-2.0 obligations and notices; track the vendored browser bundle separately from npm audit/SBOM results; preserve exact upstream provenance and version evidence. |
| YouTube compliance evidence | Review guide, privacy/terms pages and technical workflow documentation are present; separate audit correspondence and screencast are not established by this repository inventory | Repository evidence partial; external submission/approval status must be evidenced separately | Include dated copies of the actual YouTube correspondence, submitted screencast, submission attachments, current review status and any written approval or outstanding requirements. Do not imply YouTube endorsement or partnership. |
| Test media / demo evidence | Review guide describes the workflow; the inspected repository listing does not establish a complete licensed demo-media pack | Not verified | List each demo image/video, source, license/permission, attribution and permitted buyer use. Remove personal or third-party restricted material unless rights are documented. |
| Operating and recovery records | Operations, security handover, staging checklist and acceptance plan exist in `docs/` | Documentation exists; recovery rehearsal and live environment evidence pending | Add sanitized deployment exports, backup/recovery evidence, monitoring ownership, incident contacts, runbooks and successful witnessed recovery test. |

## 2. Repository path observations requiring resolution

The inspected review branch contains two frontend/legal page sets:

- Root: `index.html`, `privacy.html`, `terms.html`.
- `public/`: `index.html`, `privacy-policy.html`, `terms-of-service.html`, `review-guide.html`.

The root frontend links to `privacy.html` and `terms.html`; the `public/index.html` frontend links to `privacy-policy.html` and `terms-of-service.html`. The root privacy/terms pages are shorter Arabic pages, while the `public/` pages are bilingual and contain more detailed policy language. The root and public frontends also contain different API configuration logic.

**Required resolution before buyer acceptance:**

1. Confirm the exact GitHub Pages publishing source and the actual live entry URL.
2. Mark one canonical frontend and one canonical privacy/terms set for the intended release.
3. Compare every published statement with the actual deployed data flow and hosting configuration.
4. Either remove obsolete duplicates in a separately approved change or clearly mark them as legacy; do not delete or rewrite published pages without approval.
5. Re-test all links and the privacy/terms acknowledgement flow on the actual deployed site.

## 3. Controlled transfer sequence

1. **Pre-close inventory:** seller and buyer agree on the included/excluded asset schedule, legal entity or individual owner, accepted source SHA, domains, services, third-party licenses, data and liabilities.
2. **Buyer access first:** establish buyer-controlled organization and administrator accounts. Grant least-privilege access and verify recovery methods.
3. **Source transfer:** transfer repository ownership or mirror it into the buyer organization; preserve history, tags, branches, releases, issues, PRs and Actions evidence.
4. **Infrastructure migration:** transfer or recreate Pages, Render, DNS/CDN, monitoring and storage under buyer-controlled accounts. Keep staging and production separated.
5. **Credential rotation:** create buyer-owned Google Cloud/API credentials and other required secrets; update secret stores; validate operation; revoke seller-controlled credentials after acceptance.
6. **Legal and IP close-out:** execute IP assignment, contributor/contractor releases, trademark/brand assignment and third-party license schedule as applicable.
7. **Operational acceptance:** run buyer acceptance tests, live YouTube test, security review, backup/recovery rehearsal and rollback exercise on the agreed target release.
8. **Final handover:** deliver a signed asset schedule, source SHA, service inventory, sanitized configuration, SBOM, license notices, runbooks, evidence archive and list of exclusions.
9. **Access closure:** only after written buyer acceptance, remove seller access and rotate any remaining shared credentials. Preserve an agreed audit trail.

## 4. Exclusions and safeguards

- Never include plaintext API keys, passwords, recovery codes, private keys or personal identity documents in GitHub, this register, email attachments or a general buyer data room.
- A project number, public endpoint or source-code reference is not a credential and does not prove control of the associated account.
- Do not promise that a Google Cloud project, Render service, domain, Cloudflare zone, email account or YouTube API review can be transferred until the provider's current transfer rules and the account's eligibility are checked.
- Do not describe future roadmap items (including CyberShield, Origin Tracker, TikTok checking or a YouTube-side VIRIFIXO button) as implemented assets.
- This register is a diligence aid, not a legal opinion, security certification, proof of title, or buyer acceptance certificate.

## 5. Open evidence requests

| ID | Required evidence | Owner | Acceptance condition |
|---|---|---|---|
| A-01 | Seller ownership declaration and legal identity / entity details | Seller | Consistent with repository, service and IP ownership records |
| A-02 | Contributor and contractor list with signed IP assignments | Seller | All material contributions accounted for or explicitly disclosed |
| A-03 | GitHub Pages source/settings and deployment history | Seller / buyer technical lead | Published source and accepted commit identified |
| A-04 | Render service inventory and sanitized configuration export | Seller / buyer technical lead | Service, environment separation, deploy source and recovery documented |
| A-05 | Google Cloud IAM, project ownership, API enablement and quota evidence | Seller / buyer technical lead | Buyer can administer project or has an agreed migration path |
| A-06 | Domain registrar and DNS evidence, if domain is included | Seller | Control, expiry, transferability and DNS verified |
| A-07 | Cloudflare service/zone evidence, if included | Seller | Exact resources and billing/control verified |
| A-08 | Third-party asset and license provenance | Seller / legal reviewer | All material assets have documented rights and notices |
| A-09 | SBOM (CycloneDX or SPDX) for accepted release | Technical lead | Generated from exact release commit and reviewed |
| A-10 | YouTube API review correspondence and final status | Seller | Dated evidence included; no implied approval beyond written record |
| A-11 | Demo-media permissions and source register | Seller | Buyer has documented right to use each item |
| A-12 | Live staging, security, recovery and acceptance evidence | Buyer technical lead | Tests executed on exact target release and signed off |

## 6. Latest automated dependency inventory evidence (2026-12-09)

PR #7 code-bearing baseline commit [`7a27b36dfde9f5eca9a063782a889dcd1de2ff37`](https://github.com/ashrafhanfy1988-svg/virifixo/commit/7a27b36dfde9f5eca9a063782a889dcd1de2ff37) completed isolated CI run [#48234685816](https://github.com/ashrafhanfy1988-svg/virifixo/actions/runs/48234685816) with overall result `success`. The workflow successfully ran `npm audit --omit=dev`, generated a CycloneDX production SBOM, and uploaded artifact `virifixo-production-sbom` (artifact ID `16251477003`, SHA-256 `8e40cd7e26f8194a5011b5a59055a8d3222510afc5b19c2f9c3c5c9232abb8c5`). GitHub recorded the artifact as created 2026-12-09 with expiry 2027-01-08. This is a CI artifact tied to the stated review commit, not a signed release SBOM or proof of legal ownership. The generated npm SBOM/audit does not automatically inventory the manually vendored ExifReader browser bundle; continue tracking that library and its MPL-2.0 notice separately. The CI run does not establish live Staging, Production, or YouTube API acceptance.

**Current disposition:** Asset transfer readiness remains **PENDING**. No account, domain, infrastructure, secret or legal right is certified as transferred by this document.
