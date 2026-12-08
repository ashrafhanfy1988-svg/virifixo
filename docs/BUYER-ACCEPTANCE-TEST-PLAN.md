# VIRIFIXO — Buyer Acceptance Test Plan

**Document status:** Prepared for controlled review  
**Target branch:** `review/staging-api-isolation`  
**Related pull request:** #7 (Draft; not approved for merge)  
**Execution status:** All test cases below are **PENDING** until run in an authorized, isolated test environment and supported by retained evidence. This document records a test plan, not test results.

## 1. Purpose and acceptance rule

This plan gives a prospective buyer and technical reviewer a repeatable way to assess the current repository, API service, browser-side analysis, operational controls, and transfer readiness.

A test passes only when:
1. The stated preconditions are satisfied.
2. The steps are completed against the identified build and environment.
3. The expected result is observed.
4. Evidence is retained with date/time, environment, build/commit identifier, and tester.
5. Any failure or deviation is recorded and dispositioned.

Do not run destructive, load, penetration, quota-consuming, or production-impacting tests without explicit authorization and an agreed test window. Use synthetic or authorized public test material. Never place API keys, tokens, personal data, or other secrets in screenshots, logs, tickets, or this report.

## 2. Environment and evidence controls

Before execution, record:
- Git commit SHA and branch under test.
- Frontend URL and API base URL, with environment labels.
- Runtime version and deployment identifier, where available.
- Test date/time (UTC), tester, browser/device, and network context.
- Relevant non-secret configuration state (for example, whether a required key is configured).
- Test data identifiers and permission to use them.

Evidence should include redacted screenshots, sanitized request/response excerpts, CI run links, dependency audit output, and signed acceptance notes as appropriate. Store evidence in a buyer-approved location with access controls and retention rules.

**Environment rule:** Staging tests must use a separately deployed staging frontend and API with a dedicated staging origin and configuration. No staging test may silently fall back to the Production API. Do not create or deploy staging infrastructure as part of this document.

### Current automated evidence snapshot — 2026-12-08

The repository's isolated CI workflow passed on the application-code baseline commit `d8d763f2aeb98b7ba250545e017552f94a7b440f` (run [#47989594059](https://github.com/ashrafhanfy1988-svg/virifixo/actions/runs/47989594059)): 7 integration tests passed, 0 failed, and `npm audit --omit=dev` reported 0 production dependency vulnerabilities at run time. The run used Node.js 20.20.2 with `YOUTUBE_API_KEY` empty and did not call YouTube or a live hosting environment.

This evidence supports the automated CI portion for that application-code baseline. Later commits on this review branch update documentation only; they have not yet been covered by a subsequent CI run. It does not convert the buyer acceptance gates below to PASS: the buyer must still execute and retain evidence for the exact target build/environment, including any live Staging, YouTube, browser, security, recovery, legal, and transfer tests. Keep the final acceptance summary PENDING until the authorized buyer review is completed.

## 3. Test case register

All statuses start as **PENDING**. Update status only after execution: PASS, FAIL, BLOCKED, or NOT APPLICABLE. Include a linked evidence reference for every completed case.

### A. Source, release, and CI integrity

| ID | Test / preconditions | Steps | Expected result | Evidence |
|---|---|---|---|---|
| SRC-01 | Repository access; buyer-approved target commit identified | Record repository, branch, PR state, head SHA, and compare target against intended review base | Source identity is unambiguous; no unapproved merge or release is represented as complete | GitHub PR and commit links; recorded SHA |
| SRC-02 | Target commit available | Inspect changed-file list and diff; confirm changes are limited to reviewed scope | Every change is explained; no unexplained generated files, secrets, or unrelated modifications | Diff export and reviewer notes |
| CI-01 | CI workflow available for target commit | Locate the workflow run associated with the exact commit; inspect each job and log | Required jobs complete successfully on that exact commit; absent run is recorded as BLOCKED, not PASS | Run URL and job logs |
| DEP-01 | Node.js 20+ environment; lockfile present | Run clean dependency installation using the repository's documented command, then run production dependency audit | Installation is reproducible; audit output is retained and reviewed; findings are triaged rather than ignored | Runtime version, install output, audit output |
| TEST-01 | Dependencies installed | Run `npm test` from repository root | Test suite completes; test count and failures are recorded against the tested SHA | Terminal/CI output and SHA |

### B. Staging isolation and CORS

| ID | Test / preconditions | Steps | Expected result | Evidence |
|---|---|---|---|---|
| STG-01 | Dedicated staging frontend/API deployed by an authorized operator; staging environment configured | Open staging UI and inspect its effective API endpoint using browser developer tools | Requests target only the designated staging API; no Production fallback is used | Redacted network log and config evidence |
| STG-02 | Staging endpoint intentionally absent in a disposable test configuration | Attempt an API-backed action | UI reports configuration unavailable and sends no request to Production or another unintended host | Browser network log |
| STG-03 | Staging endpoint set to an invalid or insecure URL in a disposable test configuration | Attempt an API-backed action | Client rejects the endpoint and does not send the request | Console and network log |
| CORS-01 | Staging API configured with exact authorized staging origin | Send a preflight and representative request from that origin | Only the exact authorized origin receives the expected CORS permission | Sanitized response headers |
| CORS-02 | Staging API available; test origins controlled | Repeat request from Production origin and an unrelated origin | Neither origin is granted staging CORS access | Sanitized response headers |
| CORS-03 | Disposable staging instance with staging allowlist unset | Send request with an Origin header | Staging CORS fails closed; no origin is authorized | Startup/config evidence and response headers |
| CORS-04 | Production environment available only under an approved change/test plan | Verify current Production CORS behavior without changing configuration | Existing intended Production origin behavior remains intact; no staging allowlist leaks into Production | Read-only configuration and response evidence |

### C. API configuration, health, and YouTube integration

| ID | Test / preconditions | Steps | Expected result | Evidence |
|---|---|---|---|---|
| API-01 | Isolated API instance with required YouTube key configured | Request `GET /` and `GET /health` | Root status reports service metadata without exposing the key; health endpoint returns the configured/healthy result | Redacted HTTP responses |
| API-02 | Disposable isolated API instance with key absent | Request `GET /health` | Health endpoint reports unavailable configuration (documented behavior: HTTP 503); no secret is exposed | Redacted response and config record |
| YT-01 | Authorized public YouTube video URL; valid key; quota approved | Submit `POST /api/verify` with `type=video` and the URL | Structured response contains only the available data permitted by the API and application; source limitations are represented accurately | Sanitized request/response; YouTube API usage evidence |
| YT-02 | Authorized public YouTube channel URL; valid key; quota approved | Submit `POST /api/verify` with `type=channel` and the URL | Structured channel result is returned; unavailable fields are not fabricated | Sanitized request/response |
| YT-03 | Valid public test URL and configured API | Repeat a controlled verification and compare stable fields | Output is internally consistent; changes or API variability are documented rather than treated as proof of authenticity | Paired redacted reports |
| YT-04 | API key configured in secret manager/environment | Inspect repository, built frontend assets, browser network traffic, and logs | API key is never exposed to the browser, source repository, public response, or logs | Secret-scanning result and redacted inspection notes |
| YT-05 | Test account/project with quota monitoring and explicit quota budget | Exercise one normal request and review quota usage | Request uses the expected YouTube Data API service; quota use is measured and within the approved test budget | Cloud quota/usage evidence |

### D. Input validation, errors, and resilience

| ID | Test / preconditions | Steps | Expected result | Evidence |
|---|---|---|---|---|
| VAL-01 | Isolated API instance | Submit malformed JSON and missing required fields | Request is rejected safely with a controlled client error; process remains available | Sanitized response |
| VAL-02 | Isolated API instance | Submit unsupported type, malformed URL, non-YouTube URL, and URL containing credentials | Invalid inputs are rejected; no unintended outbound request is made | Request/response and server log excerpt |
| VAL-03 | Isolated API instance | Submit an unusually long URL and unexpected value types | Input is rejected or safely bounded; no crash or uncontrolled resource use | Sanitized response and runtime observation |
| ERR-01 | Controlled test conditions; no production impact | Simulate or safely induce documented upstream conditions where feasible (not found, quota/rate limit, unavailable service) | Application maps errors to appropriate controlled responses; no stack trace or secret is returned | Sanitized responses and logs |
| ERR-02 | Isolated environment and controlled network fault | Test upstream timeout behavior | Request terminates within the configured timeout tolerance and returns a controlled timeout response (documented target: 504) | Timing record and response |
| ERR-03 | Isolated environment | Cause an unexpected upstream failure using a safe test method | API returns a controlled failure; process remains healthy; diagnostic details stay server-side | Sanitized response and logs |

### E. Security controls and infrastructure assumptions

| ID | Test / preconditions | Steps | Expected result | Evidence |
|---|---|---|---|---|
| SEC-01 | Staging and Production URLs known; authorized passive review | Inspect response headers for transport and browser security protections | Current headers are documented; gaps are assessed and assigned remediation; do not claim CSP is present unless verified | Header capture and gap list |
| SEC-02 | Repository and deployment configuration access | Scan tracked files and history using an approved secret-scanning process | No live secrets are present in tracked source/history; any finding is contained and rotated through approved procedures | Scanner output; remediation record |
| SEC-03 | Browser and server logs accessible | Review representative logs and error responses | No API keys, authorization tokens, or unnecessary sensitive user data appear | Redacted log samples |
| SEC-04 | External dependency inventory available | Review package lock, CDN-loaded scripts, versions, integrity attributes, and license notices | Third-party components and risks are inventoried; CDN integrity gaps (including any missing SRI) are explicitly dispositioned | Dependency/CDN inventory |
| SEC-05 | Authorized security reviewer and isolated environment | Conduct scoped security review of input handling, outbound requests, CORS, and exposed routes | Findings are documented with severity, reproducible evidence, and remediation owner; this plan does not itself constitute a penetration test | Signed assessment report |
| INF-01 | Render deployment topology information available | Verify proxy chain, trust-proxy setting, and whether direct-origin access is possible | Express proxy trust matches actual ingress topology; spoofed forwarding headers cannot bypass controls | Provider configuration and controlled test evidence |
| INF-02 | Deployment topology and rate-limit implementation available | Verify rate-limit behavior across repeated requests and, if applicable, multiple instances | Limits behave as intended; current in-memory per-process limitation is documented; distributed deployments use a shared store or accepted compensating control | Test log and architecture decision |
| INF-03 | Authorized operator | Verify process restart and health behavior after a controlled restart | Service returns to a healthy state without disclosing secrets; restart behavior and recovery time are recorded | Deployment event and health checks |

### F. Browser-side media analysis

| ID | Test / preconditions | Steps | Expected result | Evidence |
|---|---|---|---|---|
| MEDIA-01 | Test image owned by tester or authorized for use | Analyze image locally in browser; observe network activity | UI accurately describes local processing; file is not uploaded unless a separately documented feature explicitly does so | Screen recording and network log |
| MEDIA-02 | Authorized image containing known test EXIF metadata | Run image analysis and compare displayed fields with known test fixture | Extracted fields match fixture; missing or altered metadata is identified as unavailable/changed, not proof of origin | Fixture metadata and report |
| MEDIA-03 | Authorized video test file supported by the interface | Run video preview/frame extraction and record selected frame timestamps | Preview and frame extraction complete without uploading the file; timestamps and any limits are displayed accurately | Screen recording and network log |
| MEDIA-04 | Image/video without metadata or with malformed metadata | Analyze the file | UI handles missing/invalid metadata safely and avoids authenticity claims based solely on metadata | Report and console output |
| MEDIA-05 | Large but policy-compliant test file on a controlled device | Test memory, responsiveness, and graceful handling | UI remains usable or provides a clear limitation/error; no browser crash or misleading success state | Device/browser details and recording |

### G. Recovery, rollback, and operations

| ID | Test / preconditions | Steps | Expected result | Evidence |
|---|---|---|---|---|
| OPS-01 | Documented deployment and recovery access; approved maintenance window | Execute a staging recovery/redeployment using the buyer-approved procedure | Service can be restored from documented source/configuration; required secrets are supplied securely and never embedded in artifacts | Timestamped runbook record |
| OPS-02 | Known-good deployment/build identifier and approved rollback method | Perform rollback in staging only | Prior known-good staging version is restored and health checks pass | Deployment IDs and health results |
| OPS-03 | Backup/retention responsibilities confirmed with hosting provider | Verify what source, configuration, logs, and any provider-held data are backed up and retained | Backup scope, exclusions, retention, restore owner, and provider dependencies are documented; no unsupported claim of a completed recovery drill | Provider settings and written confirmation |
| OPS-04 | Monitoring/alerting capabilities identified | Trigger a harmless test event where supported | Alert routing and ownership are demonstrated, or monitoring gaps are explicitly accepted and documented | Alert record or gap acceptance |
| OPS-05 | Incident contacts and response procedure agreed | Conduct a tabletop incident exercise for leaked API key or suspected account compromise | Key rotation, account containment, evidence preservation, communication, and service recovery responsibilities are understood | Exercise notes and action list |

### H. Legal, intellectual property, and buyer transfer

| ID | Test / preconditions | Steps | Expected result | Evidence |
|---|---|---|---|---|
| LEG-01 | Asset/IP register available | Verify authorship and assignment/permission evidence for code, design, text, logos, and other contributed assets | Chain of title or license rights are evidenced for each material asset; unresolved ownership is listed as a transaction condition | Signed assignments, licenses, contributor records |
| LEG-02 | Dependency and third-party register available | Verify licenses and service terms for runtime dependencies, CDN assets, hosting, and YouTube API use | Buyer receives an accurate obligations and restrictions schedule; no implied YouTube/Google endorsement or partnership is claimed | License/terms register and legal review |
| LEG-03 | Public privacy and terms pages available | Review disclosures against actual data flows, local browser processing, server requests, logs, and third-party providers | Public statements accurately describe current behavior and limitations; discrepancies are corrected before release/transfer | Legal review and data-flow mapping |
| XFER-01 | Buyer and seller agree transfer scope | Inventory GitHub, hosting, cloud/API, domain (if owned), email, analytics, and other operational accounts | Every asset is classified as transferable, replaceable, third-party dependent, or excluded; account ownership is not assumed from project code | Signed asset schedule |
| XFER-02 | Buyer-approved transfer plan and secure channels | Rehearse credential rotation and ownership transfer without sharing secrets in this report | Buyer can take control using least-privilege access; seller access is removed only after buyer confirms continuity | Transfer checklist and access audit |
| XFER-03 | Buyer technical team available | Have buyer independently deploy from the reviewed source and configure required environment variables | Buyer can reproduce a working isolated deployment from documented instructions without relying on undocumented seller-only steps | Buyer-signed deployment record |
| XFER-04 | Commercial/legal terms agreed separately | Reconcile source, IP, accounts, third-party dependencies, outstanding risks, and acceptance exceptions | Final acceptance is conditional on a signed schedule of included assets, exclusions, liabilities, and unresolved items | Signed acceptance and transaction schedule |

## 4. Required acceptance gates

A buyer should not treat the project as production-ready or transaction-ready solely because the source builds or unit tests pass. The following gates require evidence:

1. **Source gate:** exact reviewed commit and complete change history identified.
2. **Automated gate:** relevant CI run passes on the exact candidate commit; dependency findings are reviewed.
3. **Isolation gate:** staging frontend/API separation and fail-closed CORS behavior demonstrated live.
4. **Functional gate:** authorized YouTube video and channel checks demonstrated with quota and error behavior recorded.
5. **Security gate:** secret exposure, proxy trust, rate limiting, CDN integrity, headers, and scoped independent review assessed.
6. **Media gate:** browser-local image/video processing and metadata limitations demonstrated.
7. **Recovery gate:** staging recovery and rollback rehearsed; provider backup responsibilities clarified.
8. **Legal/IP gate:** rights, licenses, privacy statements, and third-party obligations evidenced.
9. **Transfer gate:** buyer independently deploys and takes control under a signed transfer plan.

Any gate not tested or lacking evidence remains **OPEN** and must not be represented as passed.

## 5. Final test summary template

Complete this section only after execution.

| Gate | Status | Evidence reference | Open issues / accepted exceptions |
|---|---|---|---|
| Source and release integrity | PENDING | — | — |
| CI and dependencies | PENDING | — | — |
| Staging isolation and CORS | PENDING | — | — |
| API and YouTube integration | PENDING | — | — |
| Validation and resilience | PENDING | — | — |
| Security and infrastructure | PENDING | — | — |
| Browser media analysis | PENDING | — | — |
| Recovery and operations | PENDING | — | — |
| Legal and intellectual property | PENDING | — | — |
| Buyer transfer | PENDING | — | — |

**Overall result:** NOT YET ASSESSED  
**Prepared by:** VIRIFIXO project review  
**Approval:** Requires named buyer reviewer and seller authorization after evidence review.

## 6. Important limitations

- This is a test plan, not an audit certificate, penetration-test report, compliance attestation, or warranty.
- No live staging deployment, Production change, quota-consuming test, recovery drill, legal review, or buyer transfer is claimed by this document.
- Tests involving YouTube depend on API access, current API terms, project quota, and the availability of authorized test resources.
- Browser-local processing claims must be confirmed with live network inspection for the exact build being accepted.
- Security and operational conclusions are valid only for the exact code, configuration, hosting topology, and date tested.
