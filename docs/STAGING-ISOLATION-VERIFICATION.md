# VIRIFIXO — Staging Isolation Verification

**Assessment date:** 7 December 2026  
**Scope:** Static source/configuration review on `review/youtube-api-hardening` only  
**Production changes:** None  
**Staging deployment:** Not performed; no independent staging service or URL was evidenced in the reviewed repository context.

## 1. Executive result

**Status: NOT READY FOR LIVE STAGING ACCEPTANCE.**

The review branch contains a configurable frontend API base URL, but it retains a production API fallback. The backend CORS allowlist currently permits only the existing production GitHub Pages origin. A separately hosted staging frontend on a different origin would therefore fail browser preflight unless the staging origin is explicitly and safely allowed by a staging-specific backend configuration.

The review also found that the existing automated rate-limit test supplies an `X-Forwarded-For` header while the application trusts one proxy hop. This verifies a code path in the local test process; it does not prove that the real hosting proxy overwrites/controls forwarding headers correctly.

No staging environment was deployed or contacted during this review. No Render settings, environment variables, production deployment, GitHub Pages publication, or production branch were changed.

## 2. Static evidence reviewed

| Evidence | Finding |
|---|---|
| `public/index.html` | Staging mode is selected by an explicit `ENVIRONMENT: "staging"` marker or, by default, any UI hostname other than the current Production GitHub Pages hostname (unless explicitly marked `ENVIRONMENT: "production"`). It then requires `API_BASE` and matching `API_HOST`; invalid or missing values disable YouTube requests rather than falling back to Production. |
| `public/index.html` | Non-staging mode retains the existing configurable API base and Production fallback for compatibility. |
| `server.js` | `CORS_ALLOWED_ORIGINS` accepts comma-separated exact HTTP(S) origins; malformed values fail startup and unapproved request origins receive HTTP 403. Default remains the existing Production GitHub Pages origin. |
| `server.js` | `TRUST_PROXY_HOPS` is validated as an integer from 0 to 10; default is 0 (no trusted proxy hops). Set a non-zero value only after hosting topology and forwarding-header sanitization are independently verified. |
| `server.js` | Rate limiter is in-memory and per process/instance. |
| `tests/server.integration.test.js` | Isolated HTTP tests include CORS checks, API key handling, rate-limit checks and frontend source assertions. |
| `.github/workflows/isolated-api-checks.yml` | CI runs Node.js 20 and `npm test` with an empty YouTube API key. |

## 3. Blocking items

### B1 — Frontend staging API isolation

**Source remediation added on the review branch:** when `VIRIFIXO_CONFIG.ENVIRONMENT === "staging"`, the frontend requires an HTTPS `API_BASE` and a matching `API_HOST`. It rejects the known Production Render hostname, URL paths, credentials, query strings and fragments. If configuration is absent or invalid, the YouTube verification handler displays an error and sends no request. Non-staging mode retains the existing Production default for compatibility.

**Still required:** the separately deployed staging page must load the staging configuration before the application script, and browser network evidence must prove no request reaches Production.

A proposed configuration shape (documentation example only; not an active deployed file):

```html
<script>
window.VIRIFIXO_CONFIG = {
  ENVIRONMENT: "staging",
  API_BASE: "https://<approved-staging-api-host>",
  API_HOST: "<approved-staging-api-host>"
};
</script>
<script src="...main application script..."></script>
```

The actual staging host must be selected and verified before replacing the placeholder. Do not commit secrets into this configuration; the API key belongs only in the staging backend secret store.

### B2 — Environment-specific CORS origin configuration

**Source remediation added on the review branch:** `CORS_ALLOWED_ORIGINS` supports comma-separated exact HTTP(S) origins. Wildcards, paths, credentials, queries, fragments, malformed values and empty entries are rejected at startup. The default remains the existing Production GitHub Pages origin. Requests carrying an unapproved `Origin` receive HTTP 403; approved preflight requests receive the configured CORS headers.

**Still required:** configure the exact staging UI origin only in the staging backend environment and verify allowed/blocked preflight behavior against the deployed service. No staging origin or service has been provisioned.

### B3 — Proxy trust assumption needs hosting-level validation

**Source remediation added on the review branch:** `TRUST_PROXY_HOPS` is validated as an integer from 0 to 10 and passed to Express. The default is `0` (no trusted proxy hops). A non-zero value must not be configured until the hosting ingress topology and forwarding-header sanitization are independently verified.

**Still required:** document the actual staging ingress/proxy topology, select the narrowest correct hop count, and validate effective client IP behavior using controlled requests through the real ingress. Local tests do not prove proxy security.

### B4 — Per-instance rate limiting

The limiter is process-local. It is not shared across replicas and resets on process restart. Staging must run a single instance while validating the current implementation. Multi-instance use requires a shared rate-limit store and separate testing.

## 4. Staging isolation architecture — required before deployment

Create a separate staging service, not a replacement or redeployment of the production service.

| Component | Required staging configuration |
|---|---|
| Backend service | New, separately named staging service |
| Backend source | `review/youtube-api-hardening` |
| Backend URL | Unique staging hostname, recorded before tests |
| Environment | Separate environment-variable set |
| API key | Staging secret only; never in source or frontend |
| Instance count | One instance for current in-memory limiter |
| Frontend | Separate staging origin and separate build |
| Frontend API base | Explicit staging backend URL; fail closed |
| CORS | Exact staging frontend origin, configured for staging only |
| Logs | Staging-only access and retention review |
| Test data | Public YouTube URLs only; no private customer data |

Do not create a staging service by editing the existing production Render service. Do not change the production service's branch, build command, start command, environment variables, custom domain, or deployment settings.

## 5. Acceptance test sequence

Run only after the owner has approved and a genuinely separate staging environment exists.

1. Record staging service identity, URL, branch and deployment commit.
2. Confirm production service identity and deployment commit remain unchanged.
3. Confirm staging environment contains no production secrets and production environment contains no staging-only changes.
4. Confirm the staging frontend configuration loads before application code.
5. Inspect the browser network panel and verify every verification request targets only the staging API hostname.
6. Confirm no request is sent to `virifixo-1.onrender.com`.
7. Confirm the staging backend permits the exact staging UI origin and rejects an unapproved origin.
8. Confirm root and health endpoints report the expected service/version/configuration without disclosing secret values.
9. Verify one public video and one public channel using the staging API.
10. Verify missing, invalid, private and unavailable resources return safe errors.
11. Confirm no API key appears in browser network responses, URLs, source maps, console output or logs.
12. Validate proxy-derived client IP and rate limiting with the actual staging ingress.
13. Confirm image/EXIF and video-frame workflows remain functional in the staging UI.
14. Save redacted evidence: timestamps, commit SHA, response status, screenshots and sanitized logs.
15. Stop and investigate if any staging request reaches Production.

## 6. Evidence currently available vs. not available

### Available

- Review branch and open Draft PR #6.
- Source-level configurable API base URL.
- Source-level CORS allowlist and proxy trust configuration.
- Isolated CI test source and successful earlier CI run evidence.
- Documentation of current single-instance rate-limit limitation.

### Not yet available

- A distinct staging backend service and verified hostname.
- A distinct staging frontend deployment.
- Staging-only environment variable evidence.
- Staging-specific CORS configuration and passing preflight test.
- Hosting proxy topology and verified client-IP behavior.
- Live staging YouTube video/channel test results.
- Redacted staging logs and browser network captures.
- Independent penetration-test results.

## 7. Decision

**Staging status: BLOCKED pending B1, B2 and B3 controls and explicit staging provisioning.**

The next safe engineering task is to prepare a review-branch-only change proposal for:
- fail-closed frontend staging configuration;
- exact, environment-specific CORS origin configuration;
- a testable proxy-trust configuration with tests that distinguish local test behavior from the hosting ingress.

The source remediations are committed to the review branch. GitHub Actions isolated API checks run #70 passed on the remediation test commit (Node.js 20 / `npm test`). Code review is still required. Live staging acceptance remains blocked until a separate staging service is explicitly approved and provisioned, the staging configuration is injected correctly, and the real proxy topology is validated. This report does not authorize merging, deploying, changing Production, or creating billable infrastructure.

## 8. Change-control declaration

This document records a static review only. It does not change `main`, Production, Render configuration, GitHub Pages, secrets, or external services. No live staging test is claimed.
