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
| `public/index.html` | Reads `window.VIRIFIXO_CONFIG?.API_BASE` before falling back to `https://virifixo-1.onrender.com`. |
| `public/index.html` | Sends verification requests to `API_BASE + /api/verify`. |
| `server.js` | CORS allowlist is a fixed set containing only `https://ashrafhanfy1988-svg.github.io`. |
| `server.js` | Express trusts one proxy hop for client IP derivation. |
| `server.js` | Rate limiter is in-memory and per process/instance. |
| `tests/server.integration.test.js` | Isolated HTTP tests include CORS checks, API key handling, rate-limit checks and frontend source assertions. |
| `.github/workflows/isolated-api-checks.yml` | CI runs Node.js 20 and `npm test` with an empty YouTube API key. |

## 3. Blocking items

### B1 — Production API fallback in the frontend

The frontend expression is:

```js
const API_BASE = window.VIRIFIXO_CONFIG?.API_BASE || "https://virifixo-1.onrender.com";
```

If the staging configuration is missing, misspelled, loaded too late, or empty, the staging interface silently falls back to the production API.

**Required control:** staging must use an explicit staging-only configuration loaded before the main application script. The staging build must fail closed if the staging API URL is absent or does not match the approved staging host. It must never silently use the production fallback.

A proposed configuration shape (documentation example only; not an active deployed file):

```html
<script>
window.VIRIFIXO_CONFIG = {
  API_BASE: "https://<approved-staging-api-host>"
};
</script>
<script src="...main application script..."></script>
```

The actual staging host must be selected and verified before replacing the placeholder. Do not commit secrets into this configuration; the API key belongs only in the staging backend secret store.

### B2 — CORS does not yet allow a distinct staging UI origin

The backend currently allows only the production GitHub Pages origin. A staging UI hosted on a separate hostname will not be able to complete the browser preflight request.

**Required control:** add a staging-only allowed origin through an explicit backend configuration mechanism, with exact origin matching (scheme, hostname and port), no wildcard, and a safe production default. The staging backend must allow only the chosen staging UI origin plus any other origin explicitly approved for that environment.

Until this is implemented and reviewed on the review branch, a separate-origin staging UI is blocked.

### B3 — Proxy trust assumption needs hosting-level validation

The backend uses `app.set("trust proxy", 1)`. The source comment assumes one trusted reverse proxy. The repository test does not validate the actual Render proxy chain or demonstrate that client-supplied forwarding headers cannot influence the effective client IP.

**Required control:** document the actual staging ingress/proxy topology and validate effective client IP behavior using controlled requests. Configure the narrowest correct trust policy for that topology. Do not treat the existing unit/integration test as proof of proxy security.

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

These changes must be reviewed before any staging deployment. The current report does not authorize merging, deploying, changing Production, or creating billable infrastructure.

## 8. Change-control declaration

This document records a static review only. It does not change `main`, Production, Render configuration, GitHub Pages, secrets, or external services. No live staging test is claimed.
