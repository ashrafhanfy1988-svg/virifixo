# VIRIFIXO — Technical and Security Handover Dossier

**Prepared:** 2026-12-08  
**Scope:** Review branch `review/staging-api-isolation`, Draft PR #7  
**Purpose:** Evidence-led technical handover preparation for a prospective acquirer or independent technical reviewer.

> This dossier describes the repository state and checks observed on the preparation date. It is not a certification, penetration-test report, production-readiness approval, or claim that a separate Staging environment has been deployed.

## 1. Executive status

The review branch contains defensive changes intended to prevent a Staging frontend from silently sending verification requests to the Production API, environment-scoped CORS controls, automated integration tests, and a production dependency audit in CI.

The application-code change set was tested successfully on 2026-12-08, and the subsequent documentation refresh was also rechecked successfully:
- Application-code commit: `904f84a3e194cbd6e4e42d90bac4818085222931`; PR CI run [#47988163432](https://github.com/ashrafhanfy1988-svg/virifixo/actions/runs/47988163432).
- Latest review-branch head at this dossier update: `21086c2b028750e0ab9b713a011d95c1079849a2`; CI run [#47989466768](https://github.com/ashrafhanfy1988-svg/virifixo/actions/runs/47989466768) completed successfully.
- Node.js 20.20.2 / npm 10.8.2; dependency installation completed.
- Production dependency audit: `npm audit --omit=dev` — 0 vulnerabilities reported at run time.
- Integration tests: 7 passed, 0 failed, 0 skipped.
- The test environment set `YOUTUBE_API_KEY` to empty; tests did not use a real YouTube key or make live YouTube API calls.
- These are automated CI results only. No live Staging or Production deployment was tested.

**Not established by these results:** a deployed Staging service, live Render ingress/proxy behavior, live YouTube API behavior, browser-origin CORS behavior against a hosted Staging domain, penetration-test coverage, or production deployment readiness.

## 2. Repository and review evidence

| Item | Observed state |
|---|---|
| Repository | `ashrafhanfy1988-svg/virifixo` |
| Review branch | `review/staging-api-isolation` |
| Draft review | [PR #7](https://github.com/ashrafhanfy1988-svg/virifixo/pull/7) |
| Parent review | [PR #6](https://github.com/ashrafhanfy1988-svg/virifixo/pull/6) |
| PR #7 base | `review/youtube-api-hardening` |
| Latest review-branch head at this dossier update | `21086c2b028750e0ab9b713a011d95c1079849a2` |
| CI evidence | [GitHub Actions run #47989466768](https://github.com/ashrafhanfy1988-svg/virifixo/actions/runs/47989466768) |
| Merge/deploy status | Neither PR #7 nor PR #6 was merged as part of this work; no Production deployment was performed. |

PR #7 is intentionally a Draft and must be reviewed as a change set before any merge decision.

## 3. Verified implementation scope

### Frontend Staging fail-closed behavior
- Staging mode is selected using `window.VIRIFIXO_CONFIG?.ENVIRONMENT === "staging"`.
- Staging does not inherit the Production API fallback.
- A missing, malformed, non-HTTPS, credential-bearing, or known Production Render endpoint is rejected before a verification request is sent.
- Production retains its existing configurable API base and fallback.

### API CORS isolation
- Production retains the existing GitHub Pages origin allowlist.
- Staging mode is selected using `VIRIFIXO_ENVIRONMENT=staging`.
- Staging accepts only the exact `STAGING_ALLOWED_ORIGIN` value.
- If that variable is empty, no browser origin is allowed in Staging.
- The tests exercise the explicitly allowed Staging origin, reject the Production origin from Staging, reject an unrelated origin, and verify fail-closed behavior when no Staging origin is configured.

### CI checks
- `npm ci --ignore-scripts --no-audit --no-fund`
- `npm audit --omit=dev`
- `npm test`

The audit result is time-specific and applies to the production dependency tree represented by the lockfile at that commit. It does not establish that future dependency versions will be free of vulnerabilities.

## 4. Evidence versus pending validation

| Control or capability | Evidence available | Remaining validation |
|---|---|---|
| Frontend Staging API isolation | 7 automated tests passed on the PR merge test commit | Browser test from a real, separate Staging origin |
| API CORS allowlist | Automated HTTP tests passed | Hosted Staging CORS/preflight test |
| Production dependency audit | Latest PR CI reported 0 production dependency vulnerabilities | Ongoing monitoring and periodic re-audit |
| YouTube Data API integration | Existing application code and prior review material | Live staging test using a separately controlled key |
| Render proxy trust | `app.set("trust proxy", 1)` in code | Confirm actual Render ingress topology and direct-origin exposure |
| Rate limiting | Bounded in-memory per-instance limiter; full store rejects new client buckets rather than evicting active buckets; new saturation integration test passed in CI | Verify behind Render; multi-instance deployment requires shared storage |
| CDN asset integrity | ExifReader 4.25.0 pinned in script URL | Calculate and verify SRI against the exact downloaded asset |
| Content Security Policy | No CSP currently present | Inventory all sources and migrate/protect inline script before enforcement |
| Secrets handling | API key is read server-side from environment | Verify staging secret configuration and ensure logs/browser never expose it |
| Backup and recovery | Checklist describes rollback approach | Confirm current provider backup/redeploy procedures and perform a controlled recovery exercise |
| Security penetration testing | No evidence in this review | Independent scoped security assessment before high-assurance claims |

## 5. Risk register

### High priority before any hosted Staging acceptance
1. **Environment separation:** Provision a genuinely separate Staging service only after explicit owner approval. Do not reuse or repoint the Production Render service.
2. **Independent secrets:** Use a separately controlled Staging API key/quota where available. Never copy secrets into source control, frontend configuration, logs, or this dossier.
3. **Origin configuration:** Set the exact Staging frontend origin in `STAGING_ALLOWED_ORIGIN` and `VIRIFIXO_ENVIRONMENT=staging` only on the Staging service.
4. **Proxy and rate-limit trust:** Confirm Render's actual proxy chain before treating `trust proxy=1` and client-IP rate limits as validated.

### Medium priority before public or acquisition-grade security claims
1. Add verified SRI to the pinned ExifReader CDN asset, or self-host the reviewed asset with a controlled update process.
2. Design and test a CSP compatible with the current page. The large inline script means a strict policy should not be added blindly; prefer migration to an external versioned script or a carefully reviewed nonce/hash strategy.
3. Enable continuous dependency alerts and define a recurring audit cadence.
4. Evaluate a shared rate-limit store if the service will run multiple instances.
5. Perform independent security testing and document findings and remediation.

### Operational limitations
- The rate limiter is bounded per process. When the bucket store is full, new client buckets are rejected temporarily rather than evicting active clients' buckets. It remains per process and does not coordinate across multiple instances.
- The CI environment did not use a real YouTube API key and did not test YouTube quota, credentials, or live upstream behavior.
- Passing automated tests is not equivalent to penetration testing or a production security certification.

## 6. Staging acceptance test plan

Perform only after separate Staging provisioning is explicitly approved.

1. Confirm the Staging service identifier, repository branch, deployment commit, and independent environment variables.
2. Confirm `VIRIFIXO_ENVIRONMENT=staging` and exact `STAGING_ALLOWED_ORIGIN`.
3. Confirm the Staging frontend is configured with its own HTTPS API endpoint and cannot fall back to `https://virifixo-1.onrender.com`.
4. From the actual Staging website, inspect browser network requests and confirm all API calls go only to the Staging API.
5. Confirm CORS preflight succeeds for the exact Staging origin and fails for Production and unrelated origins.
6. Confirm the Staging API root and health endpoint report expected configuration without disclosing secrets.
7. Test one public video and one public channel using the Staging-only key; record sanitized request/response evidence.
8. Test invalid, private, deleted, unsupported, timeout, quota, and rate-limit cases.
9. Confirm no API key appears in page source, browser network payloads, logs, screenshots, or reports.
10. Confirm rate-limit behavior and proxy-derived client IP under the real hosting route.
11. Record test date, commit SHA, environment identifier, result, and sanitized evidence for every test.
12. Obtain owner review of all evidence before any merge or Production release decision.

## 7. Acquisition and ownership-transfer checklist

Before transfer:
- Identify the legal owner of the repository, domains, hosting accounts, API projects, keys, design assets, and third-party subscriptions.
- Prepare an inventory of all services, repositories, workflows, environment variables by name only, external APIs, and data flows.
- Confirm applicable third-party terms, YouTube API compliance status, privacy notices, and any outstanding provider reviews.
- Separate implemented capabilities from roadmap proposals in all commercial materials.
- Prepare a sanitized architecture diagram, deployment guide, test evidence, known-issues register, and incident/rollback procedures.

At transfer:
- Use the buyer's controlled organization and hosting accounts.
- Transfer repository ownership and required administrative roles through provider-supported mechanisms.
- Rotate credentials and issue buyer-controlled API keys; do not send existing secrets in this dossier.
- Reconfigure CI/CD and environment variables under buyer ownership.
- Verify access removal for former owners and contractors where appropriate.
- Run buyer-led acceptance tests and sign off on the exact commit and deployment identifiers.

After transfer:
- Confirm monitoring, billing ownership, alert routing, backups, dependency alerts, and incident contacts.
- Record the final asset inventory, credential rotation, access review, and acceptance sign-off.

## 8. Explicit release restrictions

This dossier does not authorize:
- Merging PR #7 or PR #6.
- Deploying or changing Production.
- Creating a Render service or other paid infrastructure.
- Adding, revealing, or rotating API keys or other secrets.
- Sending external emails or making commitments to prospective buyers.
- Claiming that future roadmap items are already implemented.

Each action requires separate owner approval.

## 9. Evidence maintenance

For each subsequent review, update this dossier only when a new test or inspection has actually been completed. Record the exact commit, run URL, date, test environment, result, and limitations. Never replace a pending/live-test item with a "passed" status based only on CI.
