# VIRIFIXO — Buyer Operations, Maintenance and Recovery Manual

**Prepared:** 2026-12-10  
**Repository:** `ashrafhanfy1988-svg/virifixo`  
**Review branch:** `review/staging-api-isolation`  
**Audience:** Acquiring company, operations team, platform engineers and technical reviewers.

> This is an operational guide based on the source inspected on the preparation date. It is not evidence that a new Staging environment exists, that the instructions have been rehearsed against the current Production account, or that any buyer has accepted the system. Confirm the exact release commit and provider configuration before acting.

## 1. Service overview

VIRIFIXO currently consists of:
- A browser frontend published from the repository's `public/` content (the public demo has historically been served through GitHub Pages).
- A Node.js / Express API in `server.js`.
- Server-side YouTube Data API v3 requests using the `YOUTUBE_API_KEY` environment variable.
- Browser-side image/video inspection features, including the locally self-hosted ExifReader 4.57.0 bundle under `public/vendor/` with its MPL-2.0 licence text retained alongside it.
- GitHub Actions checks defined in `.github/workflows/isolated-api-checks.yml`.

The API currently exposes:
- `GET /` — service metadata and whether an API key is configured; it does not return the key.
- `GET /health` — health/configuration status. It returns HTTP 200 when the key is configured and HTTP 503 when it is not.
- `POST /api/verify` — accepts a JSON body with `type` (`video` or `channel`) and a YouTube `url`.

The current API version constant in the inspected source is `5.6`. Confirm the deployed commit before assuming the live service matches this source.

## 2. Access and security prerequisites

Before operating the system, the buyer must have:
- Administrative access to the buyer-controlled GitHub organization/repository.
- Authorized access to the relevant hosting account and service.
- A buyer-controlled Google Cloud project and YouTube Data API configuration, as required by Google's current rules and any applicable API review.
- A secure secrets manager or hosting-provider environment-variable facility.
- MFA enabled for all privileged accounts and at least two appropriately controlled administrators.
- A documented incident contact and billing owner.

Never store API keys, passwords, personal access tokens, recovery codes, or private credentials in Git, issue trackers, screenshots, browser code, this manual, or ordinary email.

## 3. Runtime requirements and application commands

Observed repository configuration:
- Declared Node.js engine: `>=20` in `package.json`.
- Current isolated GitHub Actions workflow uses Node.js `24` for CI (`actions/setup-node`, `node-version: 24`). This CI runtime is distinct from the package's minimum engine declaration.
- Start command: `npm start`.
- Underlying command: `node server.js`.
- Test command: `npm test`.
- Dependency installation for CI: `npm ci`.

For a clean checkout of an approved release commit:

```bash
git checkout <approved-release-commit>
npm ci
npm test
npm start
```

Use the exact Node.js major version supported by the approved deployment configuration. The current CI workflow uses Node.js 24, while the package manifest declares a minimum engine of Node.js 20; the actual deployed provider runtime must be verified separately. Do not upgrade runtime or dependencies during an incident unless the change is separately tested and approved.

The API listens on `process.env.PORT`, falling back to port `10000`, and binds to `0.0.0.0`.

## 4. Required environment configuration

| Variable | Purpose | Handling |
|---|---|---|
| `PORT` | Hosting platform's assigned listening port | Normally supplied by host; do not hardcode a public port |
| `YOUTUBE_API_KEY` | Server-side YouTube Data API credential | Required for successful API health status and verification; store only as a secret |
| `VIRIFIXO_ENVIRONMENT` | Set to `staging` to enable Staging CORS behavior | Set only on an isolated Staging API service |
| `STAGING_ALLOWED_ORIGIN` | Exact browser origin permitted by Staging CORS | Set to the complete Staging origin; no wildcard |

Important environment behavior:
- When `VIRIFIXO_ENVIRONMENT=staging`, the API permits only the exact `STAGING_ALLOWED_ORIGIN`; if it is unset, the browser-origin allowlist is empty (fail-closed).
- The frontend must separately be configured with its Staging environment and its own HTTPS API endpoint. Its Staging logic is designed not to inherit the Production API fallback and to reject the known Production Render host.
- Do not set Staging variables on Production.
- Production's current CORS allowlist is the GitHub Pages origin present in source. Changing the frontend domain requires a separately reviewed API CORS change.
- No secret values belong in frontend configuration.

## 5. Deployment procedure — controlled release only

The following is a generic safe sequence. Confirm the actual provider settings and current deployment method; this manual does not assert that a Staging service has been provisioned.

1. Select the exact reviewed commit and record its full SHA.
2. Review the complete diff, open pull requests, CI results, dependency audit and outstanding security issues.
3. Confirm written approval for the target environment and release.
4. Deploy to a separate Staging service first. Do not repoint, rename, or overwrite the Production service to create Staging.
5. Configure Staging with independent secrets and the exact Staging frontend origin.
6. Deploy the matching Staging frontend build/configuration. Confirm all API requests target only the Staging API.
7. Run the acceptance sequence in `STAGING-RELEASE-CHECKLIST.md`.
8. Record deployment ID, commit SHA, timestamp, test results, and sanitized logs.
9. Obtain explicit release approval before any Production change.
10. For a Production release, use the provider's reviewed deployment mechanism and preserve the prior known-good deployment identifier for rollback.

Never infer that a successful GitHub Actions run means a hosted deployment occurred.

## 6. Routine health checks

After a deployment, and during routine monitoring, request the following endpoints from an authorized operational environment:

```bash
curl -i https://<approved-api-host>/
curl -i https://<approved-api-host>/health
```

Expected behavior from the inspected code:
- `/` returns JSON identifying the service, status, API version and provider, plus a boolean `configured` value.
- `/health` returns HTTP 200 and `ok: true` when `YOUTUBE_API_KEY` is configured.
- `/health` returns HTTP 503 and `ok: false` when the key is absent.

Do not publish raw operational output if it includes internal service details. These endpoints do not prove YouTube quota availability or successful access to every requested video/channel.

## 7. Verification API operational behavior

The API expects a JSON request similar to:

```json
{
  "type": "video",
  "url": "https://www.youtube.com/watch?v=<public-video-id>"
}
```

For a channel, use `"type": "channel"` and a supported public channel URL (handle, channel ID, or legacy username form).

Operational responses to recognize:
- HTTP 400 — invalid JSON, unsupported type, or invalid URL.
- HTTP 404 — no matching public video/channel item returned.
- HTTP 429 — application rate limit or upstream YouTube rate limit.
- HTTP 502 — upstream service or connection failure.
- HTTP 503 — missing/invalid API configuration or exhausted YouTube quota.
- HTTP 504 — upstream timeout.
- HTTP 200 — a structured response was returned; it is metadata returned by YouTube Data API and is not proof of content authenticity.

The current request timeout to YouTube is 15 seconds. The API rejects unsupported hosts and non-HTTPS YouTube URLs. Do not increase request limits or relax URL validation without security review.

## 8. Monitoring and logs

Operational team should monitor:
- Service availability and repeated health-check failures.
- HTTP 4xx/5xx rates, especially 429, 502, 503 and 504.
- Hosting restarts, memory/CPU pressure, deployment failures and unexpected traffic.
- YouTube API quota consumption and Google Cloud/API configuration notices.
- Dependency and security advisories.
- Unauthorized access attempts and account security alerts.

The current application logs sanitized verification failure status/code and generic internal error metadata. Avoid enabling verbose upstream request logging or dumping request headers, environment variables, or exception objects that could expose secrets.

The current source does not establish a complete monitoring, alerting, centralized log-retention, or incident-management stack. The buyer must select and configure these services under buyer ownership.

## 9. Rate limiting — current limitation

The API currently uses an in-memory fixed-window limit of 30 verification requests per client IP per 15 minutes, with a per-process bucket map. It is a lightweight demo safeguard, not a distributed abuse-prevention system.

- The counter resets when the process restarts.
- Separate application instances do not share counters.
- Client IP accuracy depends on the actual trusted proxy path. The source currently sets Express `trust proxy` to `1`; verify the real Render ingress topology and direct-origin exposure before relying on this for enforcement.
- For multiple instances or production-grade abuse protection, design and test a shared rate-limit store and appropriate edge/WAF controls.

Do not advertise this limiter as enterprise-grade DDoS protection.

## 10. Backup, restore and rollback

### Data and configuration
The inspected API source does not configure an application database. The current code processes YouTube API responses in memory and does not itself write those responses to a database. This does not rule out logs, provider metadata, backups, or processing by third-party infrastructure.

Preserve and back up under controlled access:
- Git repository and release tags/commit SHAs.
- Deployment configuration and non-secret infrastructure documentation.
- Environment-variable names and secret ownership/rotation records (not secret values).
- CI workflow files and test evidence.
- Legal, API compliance, and acquisition data-room documents.
- Any separately configured monitoring or external data store, if later introduced.

### Restore sequence
1. Identify the last known-good approved commit and deployment.
2. Confirm the incident scope and whether credentials may have been exposed.
3. If the problem is application code, redeploy the last known-good commit using the provider's supported rollback/redeploy controls.
4. If a credential is suspected compromised, revoke/rotate it in the provider console, update the hosting secret store, and redeploy/restart as required.
5. Re-run `/`, `/health`, and the approved Staging acceptance checks.
6. Record the cause, timeline, affected deployments, credential actions, and recovery verification.

A recovery drill has not been evidenced in this review. The acquiring operator must rehearse restoration in an isolated environment before relying on this procedure.

## 11. Incident response playbooks

### A. API reports not configured
- Check `/health` and the hosting service's environment-variable configuration.
- Confirm the variable name is exactly `YOUTUBE_API_KEY`.
- Confirm the secret is present without printing its value.
- Restart/redeploy only through the approved provider workflow.
- If configuration is correct but the issue persists, inspect sanitized provider logs and Google Cloud API status.

### B. YouTube quota or rate limit
- Distinguish local HTTP 429 from YouTube quota exhaustion reported as HTTP 503.
- Check quota usage and API project restrictions in the authorized Google Cloud account.
- Do not create extra projects or keys to evade platform limits.
- Communicate service unavailability clearly and retry only in accordance with applicable policies.

### C. API unavailable after deployment
- Check provider deployment status and logs.
- Check `/` and `/health`.
- Compare the deployed commit with the approved release SHA.
- Roll back to the last known-good deployment if the failure is release-related and rollback is safe.
- Preserve sanitized evidence for later diagnosis.

### D. Suspected credential exposure
- Treat the credential as compromised; do not paste it into chat, tickets, or logs.
- Revoke or rotate it in the Google Cloud/API console under the account owner's authority.
- Update the secret store, redeploy, and validate service health.
- Review access logs and repository history; removing a secret from the latest commit does not invalidate a leaked key.
- Record who authorized the rotation and when it took effect.

### E. Abuse or unexpected traffic
- Preserve relevant sanitized logs and provider security events.
- Apply provider-supported traffic controls or temporarily restrict access where authorized.
- Remember the current in-memory limiter is not a substitute for edge protection or a shared distributed limiter.
- Do not block broad networks or change rate-limit behavior without assessing legitimate user impact.

## 12. Maintenance schedule

| Frequency | Recommended task | Evidence to retain |
|---|---|---|
| Each deployment | CI, diff review, smoke tests, commit/deployment matching | Run URL, commit SHA, deployment ID |
| Weekly | Review availability, error trends, quota and provider alerts | Operations log |
| Monthly | Re-run dependency audit; review access and secrets ownership | Audit output, access review |
| Quarterly | Review API policies, privacy statements, third-party services and recovery contacts | Compliance checklist |
| At least annually and after major changes | Independent security assessment and restore exercise | Findings, remediation and drill report |
| On personnel/ownership change | Revoke unneeded access and rotate affected credentials | Access/rotation record |

These are recommended operating controls, not existing automated schedules.

## 13. Buyer acceptance checklist

- [ ] Buyer controls the repository and approved release commit.
- [ ] Buyer controls hosting, Google Cloud/API and billing accounts.
- [ ] MFA and recovery contacts are configured.
- [ ] Production and Staging are separate and use independent secrets.
- [ ] Frontend points to the intended API environment.
- [ ] CORS preflight and disallowed-origin behavior have been tested from a hosted browser.
- [ ] `/` and `/health` behave as expected.
- [ ] Public video and channel checks pass against the live API.
- [ ] Quota, timeout, invalid URL and rate-limit cases have been tested.
- [ ] No secrets appear in frontend source, network responses, logs or reports.
- [ ] Monitoring and incident alert routing are operational.
- [ ] Backup/restore and rollback have been rehearsed.
- [ ] Legal/IP and third-party licence diligence is complete.
- [ ] Outstanding risks and roadmap-only capabilities are acknowledged in writing.

## 14. Known limitations and release restrictions

**Code-bearing baseline PR #7 automated evidence (2026-12-09):** the code-bearing baseline commit [`7a27b36dfde9f5eca9a063782a889dcd1de2ff37`](https://github.com/ashrafhanfy1988-svg/virifixo/commit/7a27b36dfde9f5eca9a063782a889dcd1de2ff37) completed isolated CI run [#48234685816](https://github.com/ashrafhanfy1988-svg/virifixo/actions/runs/48234685816) with overall status `completed` / `success`. The run's recorded steps include Node.js setup, `npm ci --ignore-scripts --no-audit --no-fund`, `npm audit --omit=dev`, CycloneDX production SBOM generation and artifact upload, and `npm test`; each recorded job step completed successfully. The workflow currently configures Node.js 24. The SBOM artifact was created on 2026-12-09 and is retained until 2027-01-08 (subject to GitHub artifact retention). This run record does not by itself establish a live hosted Staging test, Production deployment, or successful live YouTube API operation.

At the time of preparation:
- No separately deployed Staging service has been verified.
- No live hosted Staging browser/CORS test is evidenced.
- No live YouTube API acceptance test is evidenced by the isolated CI run.
- Render proxy topology has not been independently confirmed.
- The rate limiter is in-memory and per instance.
- ExifReader 4.57.0 is self-hosted from `public/vendor/` and its MPL-2.0 licence text is retained. The static `public/index.html` contains a meta Content Security Policy with an explicit Production API host; the policy delivered by the actual hosted site and any response-header policy still require live verification.
- A recovery rehearsal and independent penetration test are not evidenced.
- This manual does not establish ownership or transferability of third-party accounts or a custom domain.

This document does not authorize merging PR #6 or PR #7, changing Production, provisioning paid services, rotating secrets, or making external commitments. Each requires explicit owner approval.
