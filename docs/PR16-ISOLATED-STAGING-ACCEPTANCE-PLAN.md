# VIRIFIXO — Isolated Staging Acceptance Plan (PR #16)

**Status:** Prepared; execution blocked pending a separately provisioned Staging API origin and preview URL.  
**Target branch:** `integration/safelink-current-staging`  
**Production policy:** Do not change Render Production, public GitHub Pages, production API keys, or YouTube review configuration during these checks.

## 1. Current verified baseline

- PR #16 is open, Draft, and unmerged.
- Its latest reviewed head at preparation time was `38b657c096aaea2a0f99f156c1928b3d67efaeb8`.
- The PR description records a successful Node.js 24 workflow: clean install, production dependency audit with 0 vulnerabilities, 100 tests passed, 0 failed, 0 skipped, and syntax checks passed.
- These are automated checks; they do not establish hosted Staging behavior.

## 2. Blocking prerequisites — do not guess values

- [ ] Provision or identify a dedicated HTTPS Staging API origin, separate from `https://virifixo-1.onrender.com`.
- [ ] Identify the exact Staging frontend/Preview origin.
- [ ] Confirm Staging environment configuration uses `VIRIFIXO_ENVIRONMENT=staging`, an explicit `API_BASE`, and an exact `STAGING_ALLOWED_ORIGIN`.
- [ ] Confirm the Staging API key/configuration is isolated from Production. Never place secrets in browser code, repository files, screenshots, or test output.
- [ ] Confirm the actual proxy/ingress topology before relying on forwarded client-IP headers or changing trusted proxy hops.

## 3. Configuration review before browser execution

- [ ] Review the Staging frontend Content-Security-Policy. The current `public/index.html` CSP allows `connect-src 'self' https://virifixo-1.onrender.com`; it does not yet declare a separate Staging API origin.
- [ ] Once the exact Staging origin is known, allow only that exact HTTPS origin in the Staging-specific CSP. Do not use wildcards and do not replace the Production site's policy.
- [ ] Verify the Staging frontend has an explicit Staging `API_BASE` and fails closed if it is absent.
- [ ] Verify Staging rejects the Production Render origin.
- [ ] Verify no client-side API key or secret is present.

## 4. Hosted browser acceptance matrix

Record browser/version, timestamp, Preview URL, Staging API origin, and evidence for every executed case.

| ID | Test | Expected result | Status |
|---|---|---|---|
| STG-01 | Open isolated Preview page | Loads without uncaught errors | BLOCKED |
| STG-02 | Inspect browser Network during page load and use | No requests to Production Render | BLOCKED |
| STG-03 | Call Staging health endpoint | Reports ready Staging service/version | BLOCKED |
| STG-04 | Allowed-origin CORS preflight | HTTP 204 with exact allowed origin | BLOCKED |
| STG-05 | Disallowed-origin CORS preflight | HTTP 403; no permissive CORS headers | BLOCKED |
| STG-06 | Submit SafeLink URL | Request reaches Staging API only; expected bounded heuristic response | BLOCKED |
| STG-07 | SafeLink private/local destination cases | Rejected safely; server does not fetch destination | BLOCKED |
| STG-08 | QR image decode in supported browser | Decodes locally; image bytes and decoded payload are not sent to API | BLOCKED |
| STG-09 | QR fallback in unsupported browser | Clear unsupported message; pasted text can be reviewed locally | BLOCKED |
| STG-10 | QR bounds | More than 20 codes and oversized inputs are bounded/rejected as designed | BLOCKED |
| STG-11 | Rate-limit behavior | Excess requests return 429 and a meaningful Retry-After value | BLOCKED |
| STG-12 | Local image/video analysis | No selected image/video bytes are uploaded | BLOCKED |
| STG-13 | CSP console inspection | No CSP violations for the approved Staging endpoint; no broadening | BLOCKED |

## 5. Evidence required to close the gate

- Sanitized browser Network evidence showing the destination host for each request.
- Sanitized CORS preflight/response headers for allowed and disallowed origins.
- Staging health response with secrets omitted.
- Rate-limit response headers and repeatable request counts.
- Evidence that QR and local media bytes remain browser-local.
- Console output with no uncaught errors or unexpected CSP violations.
- Confirmation that Production Render and the public site were not modified.

## 6. Stop conditions

Stop and do not continue if any test:
- sends a request to Production unexpectedly;
- exposes an API key, token, private URL, or QR payload;
- accepts an unapproved CORS origin;
- requires changing Production configuration;
- depends on trusting forwarded client-IP headers without a verified ingress chain.

## 7. Acceptance decision

The gate remains **NOT RUN / BLOCKED** until the separate Staging API and Preview origins are identified and the matrix is executed. Passing CI alone does not change this status. Do not mark this document or PR as final certification.
