# VIRIFIXO — Technical and Security Handover Dossier

**Prepared:** 2026-12-08  
**Scope:** Review branch `review/staging-api-isolation`, Draft PR #7  
**Purpose:** Evidence-led technical handover preparation for a prospective acquirer or independent technical reviewer.

> This dossier describes the repository state and checks observed on the preparation date. It is not a certification, penetration-test report, production-readiness approval, or claim that a separate Staging environment has been deployed.

## 1. Executive status

The review branch contains defensive changes intended to prevent a Staging frontend from silently sending verification requests to the Production API, environment-scoped CORS controls, automated integration tests, and a production dependency audit in CI.

The latest inspected code CI run is [#48059685667](https://github.com/ashrafhanfy1988-svg/virifixo/actions/runs/48059685667), completed successfully on review commit `d859d2b60ccb4dbb966dd328273c31fd84c20805` on 2026-12-08.
- CI runtime: Node.js 24.
- Production dependency audit: `npm audit --omit=dev` — 0 vulnerabilities reported at run time.
- Integration tests: 18 passed, 0 failed, 0 skipped.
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
| Last CI-tested code-bearing review commit | `d859d2b60ccb4dbb966dd328273c31fd84c20805` |
| Current review branch | `review/staging-api-isolation` (follow PR #7 for the current head) |
| CI evidence | [GitHub Actions run #48059685667](https://github.com/ashrafhanfy1988-svg/virifixo/actions/runs/48059685667) |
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
| Frontend Staging API isolation | 18 automated tests passed on review commit `d859d2b...` | Browser test from a real, separate Staging origin |
| API CORS allowlist | Automated HTTP tests passed | Hosted Staging CORS/preflight test |
| Production dependency audit | Latest PR CI reported 0 production dependency vulnerabilities | Ongoing monitoring and periodic re-audit |
| YouTube Data API integration | Existing application code and prior review material | Live staging test using a separately controlled key |
| Render proxy trust | `app.set("trust proxy", 1)` in code | Confirm actual Render ingress topology and direct-origin exposure |
| Rate limiting | Bounded in-memory per-instance limiter; full store rejects new client buckets rather than evicting active buckets; new saturation integration test passed in CI | Verify behind Render; multi-instance deployment requires shared storage |
| Third-party browser library | ExifReader 4.57.0 self-hosted under `public/vendor/` with MPL-2.0 licence text | Confirm bundle matches upstream v4.57.0 and retain update/provenance records |
| Content Security Policy | Expanded meta CSP with explicit script, style, image, media, font, connection, object, base, form and frame directives | Verify in supported browsers; meta CSP cannot set `frame-ancestors` |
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
1. Maintain the self-hosted, version-pinned ExifReader bundle; verify upstream releases and licence changes before updating.
2. Expand and test the baseline CSP after inventorying required image, style, media, font and connection sources; keep `frame-ancestors` in a hosting response header where supported.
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

## 10. Frontend hardening follow-up (2026-12-08)

The following changes were committed to the review branch after the earlier security review:

- Frontend API endpoint validation now requires HTTPS, a hostname, no embedded username/password, no query string, and no fragment. Staging continues to reject the known Production Render hostname.
- HTML entity decoding for untrusted API text no longer assigns that text to `innerHTML`; it decodes a limited set of named and numeric entities without parsing HTML.
- Regression coverage was added for the decoder implementation and unsafe API-base rejection.

**Verification evidence:** GitHub Actions run [#48050982862](https://github.com/ashrafhanfy1988-svg/virifixo/actions/runs/48050982862) completed successfully on review-branch commit `c4e2e350460d772e741b6f8d64b8ecb886cfa53a` on 2026-12-08. The run reported 8 tests passed, 0 failed, 0 skipped, and `npm audit --omit=dev` reported 0 production dependency vulnerabilities.

**Limitations remain:** This is code-level hardening and automated CI evidence, not browser-based adversarial testing or a penetration test. ExifReader is self-hosted and version-pinned. The application script has been extracted to a same-origin asset and a baseline meta CSP is active; broader source restrictions and browser acceptance remain pending. The live Render proxy chain, hosted Staging CORS, and browser behavior remain untested.


## 11. ExifReader security update (2026-12-08)

- The former browser dependency was ExifReader 4.25.0, a release within published affected ranges for denial-of-service issues in compressed metadata and crafted HEIC/AVIF parsing. Published fixes include 4.39.0 and 4.41.1 respectively; the repository now uses upstream ExifReader 4.54.0, for which the current Snyk package view lists zero direct vulnerabilities at review time.
- The 4.57.0 upstream browser bundle is committed as `public/vendor/exif-reader-4.57.0.js`; its MPL-2.0 licence text is retained as `public/vendor/EXIFREADER-LICENSE-MPL-2.0.txt`.
- `public/index.html` now loads the local, versioned asset rather than the jsDelivr 4.25.0 URL. This removes the runtime CDN dependency for this library and reduces third-party script supply-chain exposure.
- CI regression coverage checks the local asset and licence presence. A passing CI run is still required after these commits.
- No SRI hash is needed for this same-origin self-hosted script. The baseline meta CSP is active, but do not claim complete browser hardening or penetration-test coverage.

**CI verification for this update:** Run [#48051469864](https://github.com/ashrafhanfy1988-svg/virifixo/actions/runs/48051469864) completed successfully on 2026-12-08: 9 tests passed, 0 failed, 0 skipped; `npm audit --omit=dev` reported 0 production dependency vulnerabilities. The tests verify the versioned local ExifReader file and its retained MPL-2.0 licence, but do not constitute a browser-based metadata parsing test or penetration test.


## 12. Baseline script CSP (2026-12-08)

- Moved the 28.8 KB inline application script from `public/index.html` to same-origin `public/app.js`.
- Added a meta CSP with `script-src 'self'; object-src 'none'; base-uri 'self'; form-action 'self'`. The page no longer contains an inline script element or inline event-handler attributes.
- This is a deliberately narrow baseline policy. It does not yet restrict image, style, font, media, or connection sources, and meta CSP cannot enforce `frame-ancestors` or response-header-only directives. It is not a complete CSP or a substitute for security headers at the hosting layer.
- Automated checks were added for external-script loading and the baseline policy. Browser acceptance remains pending.

**CSP and extracted-script CI evidence:** Run [#48051818833](https://github.com/ashrafhanfy1988-svg/virifixo/actions/runs/48051818833) completed successfully on 2026-12-08: 10 tests passed, 0 failed, 0 skipped; `npm audit --omit=dev` reported 0 production dependency vulnerabilities. This run includes static checks for the external app script, baseline CSP directives, and self-hosted ExifReader file/licence presence. It does not prove browser enforcement or compatibility.

**Vendor provenance and Node 24 CI update:** The self-hosted ExifReader 4.57.0 file was compared with upstream `mattiasw/ExifReader` tag `v4.57.0`; both Git blob SHA values are identical: `24780393508fa5004c818d76b59292c117e05fbe` (163,253 bytes). A Node smoke test now loads the bundle and verifies the `load` and `loadView` API exports. CI run [#48052017035](https://github.com/ashrafhanfy1988-svg/virifixo/actions/runs/48052017035) passed, including dependency audit (0 production dependency vulnerabilities) and the integration test step. The workflow now uses `actions/checkout@v7`, `actions/setup-node@v7`, and Node.js 24; the prior Node 20 deprecation warning no longer appears.


## 13. Current ExifReader release and real-file regression (2026-12-08)

- Updated the locally hosted browser bundle from 4.54.0 to upstream ExifReader 4.57.0 after confirming npm lists 4.57.0 as the latest published version at review time. The 4.57.0 bundle and MPL-2.0 licence file match the upstream `v4.57.0` tag byte-for-byte by identical Git blob SHA values: bundle `24780393508fa5004c818d76b59292c117e05fbe` (163,253 bytes); licence file also matches its upstream blob.
- The browser parser now calls `ExifReader.load(file, {expanded:true, includeOffsets:true, length:"auto"})`. ExifReader requires `includeOffsets:true` together with `expanded:true` when using `length:"auto"`; this option lets the browser read metadata ranges from the local File object instead of eagerly loading the entire image file.
- Added a generated 837-byte JPEG fixture with known EXIF Make, Model, DateTimeOriginal and Software tags. The regression test loads it as a Node `File` using `length:"auto"` and verifies all four expected metadata values. The test also asserts that the EXIF display path uses `textContent` and not `innerHTML`.
- CI run [#48052697574](https://github.com/ashrafhanfy1988-svg/virifixo/actions/runs/48052697574) completed successfully on 2026-12-08: 12 tests passed, 0 failed, 0 skipped; `npm audit --omit=dev` reported 0 production dependency vulnerabilities.
- Advisory database caveat: npm lists 4.57.0 as the current package version, while the Snyk package page available during this review still lists 4.54.0 as its latest indexed version and reports no known direct issues for that indexed release. Therefore do not describe 4.57.0 as independently Snyk-cleared; continue monitoring advisories and upstream releases.
- This confirms parser operation against one controlled JPEG fixture and static text-rendering safeguards. It is not a browser UI acceptance test, a representative corpus test across formats, or a penetration test.

## 14. EXIF metadata text-injection fixture and API response headers (2026-12-08)

- Added the JPEG fixture's EXIF ImageDescription value as the adversarial string `<img src=x onerror=alert(1)>` and exposed Image Description in the EXIF report fields.
- The regression test confirms ExifReader extracts the exact markup-like value, and the reviewed EXIF rendering path inserts values through `textContent`, not `innerHTML`. This is a code-path regression check, not an automated real-browser proof that script execution is impossible.
- Added `Permissions-Policy: camera=(), microphone=(), geolocation=()` to API responses because the API does not require these browser capabilities.
- Added HSTS (`max-age=31536000`) only when Express considers the request secure, and added tests that it is absent for plain HTTP and present when the trusted proxy reports HTTPS. The deployment's real proxy trust chain must still be confirmed before relying on client-IP security controls or HSTS behavior in production.
- CI run [#48053022677](https://github.com/ashrafhanfy1988-svg/virifixo/actions/runs/48053022677) passed 12/12 tests, 0 failures, 0 skipped; production dependency audit reported 0 vulnerabilities.

**Audit scope note:** `npm audit --omit=dev` covers the production npm dependency tree in the lockfile; ExifReader is a manually vendored browser asset and is not represented as an npm dependency in that tree. Its provenance, release version and upstream advisory status must therefore be monitored separately. Do not describe the npm audit result as an audit of the vendored ExifReader file.

## 15. Standalone report window isolation (2026-12-08)

- The separate YouTube report window now has its `opener` property cleared to reduce reverse-tabnabbing risk.
- Its generated static document carries a no-script meta CSP: `script-src 'none'; object-src 'none'; base-uri 'none'; form-action 'none'`. Report content is cloned from the existing DOM after rendering and the report window contains no application script.
- CI regression coverage checks the popup's opener isolation and no-script CSP in the actual report-generation function. This remains a static/code-path test; browser popup behavior still needs manual acceptance.
- Latest code CI run [#48053431591](https://github.com/ashrafhanfy1988-svg/virifixo/actions/runs/48053431591) passed 12/12 tests, 0 failed, 0 skipped; production npm audit reported 0 vulnerabilities (the vendored ExifReader remains outside npm audit scope).

## 16. Expanded frontend CSP resource policy (2026-12-08)

- Expanded the meta CSP after inspecting the actual frontend resource paths: `default-src 'self'`; `script-src 'self'`; `style-src 'self' 'unsafe-inline'` (the current page uses an inline style block and style attributes); `img-src 'self' data: blob: https:` (local previews plus YouTube thumbnails); `media-src 'self' blob:` (local video previews); `font-src 'self' data:`; `connect-src 'self' https://virifixo-1.onrender.com https://*.onrender.com` (production API and Render-hosted staging endpoints); `object-src 'none'`; `base-uri 'self'`; `form-action 'self'`; `frame-src 'none'`.
- Added CI assertions for each directive. The `https:` image source is intentionally broad because YouTube Data API may return thumbnail URLs on different Google/YouTube image hosts; consider narrowing it only after collecting representative real responses and confirming all supported thumbnail hosts.
- `connect-src` currently allows Render-hosted API endpoints. If a future staging API uses a different host, it must be deliberately added to the policy and tested; do not weaken the policy to unrestricted connections.
- This is still a meta CSP. It cannot enforce `frame-ancestors`; GitHub Pages does not provide configurable response headers for this static site. A host with response-header control is needed for complete framing policy and HSTS on the frontend domain.
- No real-browser CSP report-only/enforcement test has been run in this environment. CI checks policy text and application structure only; manual browser acceptance remains required.

## 17. Local media-selection lifecycle and parser regression tests (2026-12-08)

- Updated the local file selection handler to revoke the previous object URL and clear previous image/video sources, metadata, selected-image state, report fields and extracted frames before processing a new selection. Invalid or oversized selections no longer leave the prior file's preview or analysis state active.
- Added guards to ignore late image/video load events belonging to an earlier file selection. Image/video decode errors now produce visible failure messages; invalid video metadata is not presented as valid dimensions/duration.
- Added CI parser fixtures for a valid PNG with no EXIF metadata and a corrupt unsupported payload, in addition to the existing JPEG EXIF fixture containing a markup-like description.
- Latest code CI run [#48055044146](https://github.com/ashrafhanfy1988-svg/virifixo/actions/runs/48055044146) on commit `2870104383d15d961c6504bf71e53926f13fc31c` passed 15/15 tests, 0 failed, 0 skipped; production npm audit reported 0 vulnerabilities. This run includes assertions that invalid selections clear stale EXIF and frame state.
- These are Node-based parser tests and static regression checks. They do not replace real-browser testing of image/video decoding, large-file behavior, popup printing, or CSP enforcement.

## 18. Video frame extraction lifecycle hardening (2026-12-08)

- Frame extraction now requires a loaded video with valid duration and dimensions and available current frame data before starting.
- Each extraction receives a generation token tied to the currently selected local file. Selecting another file invalidates pending extraction work; stale asynchronous completion cannot overwrite the new file's status or re-enable controls incorrectly.
- Seeking registers event listeners before changing `currentTime`, has a bounded timeout, and checks media readiness again before drawing. Very short videos use a bounded seek point. A failed extraction clears partial frames rather than presenting an incomplete set as a successful five-frame result.
- Canvas availability and frame encoding are checked. The original playback position is restored when the same file remains selected.
- Added a regression test for stale-selection guards, readiness/dimension checks, seek timeout, frame rendering, partial-frame cleanup, and playback-position restoration.
- CI run [#48056315511](https://github.com/ashrafhanfy1988-svg/virifixo/actions/runs/48056315511) on commit `40908161b0f31fe795d8931b19ed2122a357c63f` passed 16/16 tests, 0 failed, 0 skipped; production npm audit reported 0 vulnerabilities.
- These tests inspect parser behavior and application control-flow safeguards. Real-browser testing is still required for actual video decoding/seeking across formats, playback-position UX, large-file memory behavior, and print-to-PDF output.

## 19. Image analysis and report selection isolation (2026-12-08)

- Image EXIF analysis now captures the exact selected File, object URL, and an analysis-generation token before starting asynchronous parsing.
- Selecting or resetting a file invalidates pending analysis. A late EXIF result or parser error is ignored unless the same file and URL are still selected; stale completion cannot build a report or alter the new selection's button state.
- Image report construction independently checks the selected File and object URL and uses that exact URL for the report preview, preventing a report from silently borrowing a later selection's preview.
- Added regression assertions for token invalidation, post-await selection checks, report-source identity, and guarded UI cleanup.
- The image PDF control invokes the browser print dialog; saving as PDF depends on the user's browser/OS print destination. This is not a server-generated PDF download.
- Browser acceptance is still required for EXIF parsing races under real user interaction, popup/print behavior, print layout, image loading in print preview, and PDF output. Static tests do not prove these browser behaviors.

## 20. Local video verification report (2026-12-08)

- After a complete five-frame extraction, the frontend creates a separate local video report containing file name/type/size/last-modified time, browser-readable duration and dimensions, the five sample frames, their sample timestamps, and report-generation time.
- Report construction requires the same currently selected object URL, a video MIME type, valid duration, and exactly five frame images with five matching timestamps. A failed or partial extraction clears the report and partial frame state.
- Frame images are rendered as DOM image elements; file metadata and frame labels are inserted with textContent, not HTML parsing. The report is separate from both the image EXIF report and the YouTube report.
- Added a dedicated print-only CSS mode and browser print actions. “Save as PDF” opens the browser/OS print dialog; VIRIFIXO does not generate or download a PDF file directly.
- Regression assertions cover current-selection checks, five-frame/timestamp completeness, metadata rendering, report reset, and print-only report layout.
- The report summarizes local browser analysis only. Sample frames are review aids and do not establish source, authorship, date, or authenticity. The local source video is not uploaded by this report workflow.
- Real-browser acceptance remains required for video codec behavior, frame image loading, print pagination, print cancellation, and Save as PDF output. Static tests cannot validate those browser/OS interactions.

## 21. Verification after local video report implementation (2026-12-08)

- Review branch commit `f00e1e30f37d382ca9eea89976459891c3d9e05d) passed GitHub Actions run [#48058335960](https://github.com/ashrafhanfy1988-svg/virifixo/actions/runs/48058335960): 18/18 tests passed, 0 failed, 0 skipped; production npm audit reported 0 vulnerabilities.
- The added video-report regression test passed, covering five-frame completeness, current selection identity, metadata text rendering, reset cleanup, and print layout wiring.
- This is automated Node/static regression evidence, not a live browser acceptance test. Browser print/PDF, video codecs/seeking, frame rendering, and mobile layout remain pending.
- PR #7 remains open and draft; no merge, production deployment, or production-site modification was performed.


## 16. Upstream redirect rejection regression (2026-12-08)

- Review identified that the Staging-isolation branch's Google API fetch call did not explicitly reject HTTP redirects, although the parent YouTube API hardening branch used `redirect: "error"`.
- Restored explicit redirect rejection for YouTube Data API requests. The upstream request now sends the API key only in the `X-Goog-Api-Key` header and uses `redirect: "error"` so an unexpected redirect is not automatically followed.
- Extended the mocked upstream integration test to assert both the API-key header and redirect-rejection mode.
- Server change commit: `32e519ff506842d2dfb3e8ff1dc700ad48b1379b`.
- Test change / reviewed branch head: `d859d2b60ccb4dbb966dd328273c31fd84c20805`.
- GitHub Actions run [#48059685667](https://github.com/ashrafhanfy1988-svg/virifixo/actions/runs/48059685667) completed successfully on 2026-12-08. Node.js 24 / npm 11.19.1; 18 tests passed, 0 failed, 0 skipped; `npm audit --omit=dev` reported 0 vulnerabilities in the production npm dependency tree at run time.
- The run used an empty `YOUTUBE_API_KEY` and made no live YouTube or Render requests. It validates the isolated code path only.
- PR #7 remains Draft and open. No merge, Production deployment, Render service change, or live staging validation was performed.


## 22. URL validation, thumbnail allowlisting, SBOM and latest CI (2026-12-08)

- Tightened YouTube video URL parsing to require canonical supported paths and exact 11-character video IDs; shortened links must contain exactly one path segment, and Shorts/embed/live paths must match the supported structure.
- Added fail-closed startup validation for `TRUST_PROXY_HOPS` (integer 0–10) and `VIRIFIXO_RATE_MAX_BUCKETS` (integer 1–10,000). The proxy-hop default remains 1 pending verification of the actual hosting ingress topology.
- Restricted remote YouTube thumbnail assignment to HTTPS URLs on the exact hosts `i.ytimg.com`, `yt3.ggpht.com`, and `yt3.googleusercontent.com`; credentials, non-HTTPS schemes, ports and other hosts are rejected.
- Narrowed the document's image CSP source list to those exact YouTube thumbnail hosts plus local, data and blob sources.
- Added a CI-generated production-only CycloneDX SBOM and uploaded it as a 30-day GitHub Actions artifact. This is generated from the lockfile after production dependency installation and is evidence for the tested dependency graph, not a guarantee of zero future vulnerabilities.
- Final CI run [#48061892120](https://github.com/ashrafhanfy1988-svg/virifixo/actions/runs/48061892120) passed on review commit `f1ece5a26e110bcd7875d10aea354da17ecd9d46`: Node.js 24.22.3 / npm 11.19.1; 20 tests passed, 0 failed, 0 skipped; `npm audit --omit=dev` reported 0 vulnerabilities at run time; CycloneDX SBOM generation and upload succeeded.
- [Production CycloneDX SBOM artifact](https://github.com/ashrafhanfy1988-svg/virifixo/actions/runs/48061892120/artifacts/16167298037) is retained for 30 days under the repository's Actions artifact policy.
- The CI run used an empty `YOUTUBE_API_KEY` and made no live YouTube or Render calls. It does not establish live API acceptance, hosted Staging isolation, browser CSP behavior, or actual proxy/client-IP topology.
- Remaining CSP hardening: `connect-src` still permits the Render wildcard to accommodate a future Staging endpoint because no approved Staging hostname is currently evidenced. Replace it with exact Production and Staging API origins once the Staging service is provisioned. `style-src 'unsafe-inline'` remains due to current inline styles and should be removed only after a safe CSS refactor.
- PR #7 now targets `main`, remains open and Draft, and has no merge conflict reported by GitHub. No merge, production deployment, Render configuration change, or public-site modification was performed.


## 23. Local video frame memory bound and final CI (2026-12-08)

- Local video frame extraction now caps both canvas dimensions at 480 pixels. This prevents portrait videos from retaining a full-resolution vertical dimension while the width-based limit alone is applied, reducing per-frame canvas and report memory use.
- Added a regression test asserting the width and height are both included in the scale calculation.
- Final review-branch CI run [#48062469744](https://github.com/ashrafhanfy1988-svg/virifixo/actions/runs/48062469744) passed on commit `2aebae4eea7cbba1a169af84d083519e3212a882`: Node.js 24.22.3 / npm 11.19.1; 21 tests passed, 0 failed; production dependency audit reported 0 vulnerabilities at run time; production CycloneDX SBOM generated and uploaded.
- [Production CycloneDX SBOM artifact](https://github.com/ashrafhanfy1988-svg/virifixo/actions/runs/48062469744/artifacts/16169135061) is retained according to the repository's 30-day artifact policy.
- No live YouTube or Render API call was made by this CI run. No hosted Staging acceptance, real proxy topology verification, independent penetration test, or recovery exercise is implied by these results.


## 24. Local media privacy regression test and latest CI (2026-12-08)

- Added a regression test that inspects the local image/video processing path and fails if it introduces `fetch()`, `XMLHttpRequest`, `sendBeacon()`, or `FormData` usage. The test confirms local object-URL, EXIF, video preview, and canvas processing paths.
- Static review of the current frontend found one application network request: the YouTube verification request, whose JSON body contains only the selected verification type and YouTube URL. The local media-processing path does not send the selected image or video file to the server.
- This is a code-level finding for the reviewed branch, not a network-capture test of a deployed browser session. Revalidate if new upload, cloud analysis, or third-party processing features are introduced.
- Latest CI [#48062730269](https://github.com/ashrafhanfy1988-svg/virifixo/actions/runs/48062730269) passed on commit `9fee60e59380d581d4cd4d44c69ffc289b6f92b5`: Node.js 24.22.3 / npm 11.19.1; 22 tests passed, 0 failed; production dependency audit reported 0 vulnerabilities at run time; production CycloneDX SBOM generated and uploaded.
- [Production CycloneDX SBOM artifact](https://github.com/ashrafhanfy1988-svg/virifixo/actions/runs/48062730269/artifacts/16168571874) is retained according to the repository's 30-day artifact policy.
- CI uses an empty YouTube API key and does not make live YouTube or Render requests. Hosted Staging isolation, browser network-capture acceptance, actual ingress topology, independent penetration testing, and recovery exercises remain pending.


## 25. GitHub Actions immutable pinning and least privilege (2026-12-08)

- The isolated API workflow pins actions/checkout v7.0.1 to commit 3d3c42e5aac5ba805825da76410c181273ba90b1, actions/setup-node v7.1.0 to commit 949feb2413d6458794dcd2491c4babbbce0c15c1, and actions/upload-artifact v7.0.0 to commit bbbca2ddaa5d8feaa63e36b76fdaad77386f024f. These full SHAs were retrieved from the respective upstream GitHub tag refs; release pages identify the corresponding releases as verified/immutable.
- Checkout uses persist-credentials: false. Workflow-level and job-level GITHUB_TOKEN permissions are restricted to contents: read. No write or deployment permission is granted to this job.
- A regression test asserts the exact pins, read-only permissions, and credential persistence setting, and rejects floating version tags for actions in this workflow.
- Push CI run [#48063813018](https://github.com/ashrafhanfy1988-svg/virifixo/actions/runs/48063813018) and PR CI run [#48063822325](https://github.com/ashrafhanfy1988-svg/virifixo/actions/runs/48063822325) completed successfully. Production dependency audit and CycloneDX SBOM generation/upload succeeded; the test step completed successfully.
- These checks do not prove the absence of vulnerabilities in GitHub-hosted runners or upstream action code, nor do they replace continuous advisory monitoring and deliberate pin updates.
- No live YouTube or Render request was made. Hosted Staging, browser network capture, live CORS/CSP, proxy topology, independent penetration testing, load/availability testing, and disaster-recovery validation remain outstanding. PR #7 remains Draft; no merge or deployment occurred.


## 26. Strict frontend Content Security Policy hardening (2026-12-08)

- Moved the main page's embedded stylesheet into the same-origin asset `public/styles.css`; removed the embedded `<style>` block and all inline `style` attributes from `public/index.html`.
- Tightened the page's CSP to `style-src 'self'`, removing the prior `unsafe-inline` allowance for styles.
- Replaced JavaScript `element.style.display` writes and reads with `classList`-based visibility helpers so UI visibility changes do not depend on inline style attributes.
- Added regression coverage that checks the CSP directive, external same-origin stylesheet, absence of inline style attributes/style blocks, and class-based visibility behavior.
- Push CI [#48064736439](https://github.com/ashrafhanfy1988-svg/virifixo/actions/runs/48064736439) and PR CI [#48064745056](https://github.com/ashrafhanfy1988-svg/virifixo/actions/runs/48064745056) passed. Test summary: 24 passed, 0 failed. `npm audit --omit=dev` reported 0 production dependency vulnerabilities at run time, and the production CycloneDX SBOM was generated and uploaded.
- This is source-level and CI evidence only. Browser runtime behavior under CSP, including actual stylesheet loading and UI visibility flows, still requires a real browser acceptance test on a hosted review/staging environment. The published Production site has not been changed.


## 27. API response Content Security Policy (2026-12-08)

- The API middleware now adds `Content-Security-Policy: default-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'` to API responses. The API returns JSON and does not host the user-facing page, so the policy denies resource loading and framing if a response is ever interpreted as a document.
- The HTTP integration suite asserts the exact response header. Push CI [#48065084416](https://github.com/ashrafhanfy1988-svg/virifixo/actions/runs/48065084416) and PR CI [#48065093386](https://github.com/ashrafhanfy1988-svg/virifixo/actions/runs/48065093386) passed: 24 tests, 0 failures; production dependency audit reported 0 vulnerabilities at run time and SBOM generation/upload succeeded.
- Hosted Staging header verification remains pending; CI validates the local API process and does not prove deployed Render response headers.


## 28. Secondary public pages CSP hardening (2026-12-08)

- Privacy Policy, Terms of Service, and Technical Review Guide pages now load styles from same-origin external CSS files; their embedded style blocks and inline style attributes have been removed.
- Each page now declares a restrictive CSP with `default-src 'self'`, `style-src 'self'`, local/data images only, no objects, same-origin base/form restrictions, and no frames.
- Automated regression test covers all three pages and their external stylesheet references. Push CI [#48065556916](https://github.com/ashrafhanfy1988-svg/virifixo/actions/runs/48065556916) and PR CI [#48065569250](https://github.com/ashrafhanfy1988-svg/virifixo/actions/runs/48065569250) passed: 25 tests, 0 failures; dependency audit reported 0 vulnerabilities at run time and SBOM generation/upload succeeded.
- This remains static and CI evidence. Actual hosted browser rendering and CSP enforcement have not yet been verified; no Production publication was changed.


## 29. YouTube API data display alignment review (2026-12-08)

- The current URL-check feature uses public YouTube Data API responses and does not request Google Account sign-in or OAuth authorization. The Privacy Policy states that API response values are processed in memory and are not written by the current application code to a database, localStorage, or sessionStorage; browser reload/close clears the report, with an in-page maximum display lifetime of 30 days.
- To reduce policy risk under YouTube Developer Policies section III.E.4, the API now passes through the returned ISO 8601 video duration string rather than converting it to a locally derived seconds value. The frontend labels the field as YouTube's ISO 8601 duration format.
- Removed the application-generated count of available API fields and the corresponding full/partial completeness status logic. The UI now states neutrally that the request completed and that some returned fields may be unavailable; it does not calculate a completeness score from API data.
- Added a regression test to prevent reintroduction of the derived duration and completeness metrics. Push run [#48066036820](https://github.com/ashrafhanfy1988-svg/virifixo/actions/runs/48066036820) and PR run [#48066051709](https://github.com/ashrafhanfy1988-svg/virifixo/actions/runs/48066051709) passed: 26 tests, 0 failures; production dependency audit reported 0 vulnerabilities at run time and SBOM generation/upload succeeded.
- Policy reference: https://developers.google.com/youtube/terms/developer-policies (Section III.E.4). This is a conservative implementation choice, not a statement that YouTube has already approved the implementation.
- Branding review remains open: the current API attribution text should be checked against the official YouTube branding requirement to place the appropriate official logo beside the API implementation. Use only an official asset, place it beside the YouTube check component (not alongside the VIRIFIXO product name), link it to YouTube content, and verify minimum size/contrast before marking complete.


## 30. Official YouTube branding attribution implementation (2026-12-08)

- Added the standard YouTube logo asset hosted at `https://developers.google.com/youtube/images/YouTube_logo_standard_white.png` beside the YouTube API verification component. It is not placed alongside the VIRIFIXO product name or general project description.
- The logo is clickable and links to `https://www.youtube.com/`; the asset is displayed at 128 CSS pixels wide on a solid white background without recoloring or modifying the image.
- The main page CSP image allowlist now includes the exact `https://developers.google.com` origin for this official asset while retaining the existing exact YouTube thumbnail host allowlist. The Privacy Policy now discloses the browser request to developers.google.com in English and Arabic.
- Automated regression coverage checks the logo source, link, placement context, CSP allowlist, and privacy disclosure. Push run [#48066519010](https://github.com/ashrafhanfy1988-svg/virifixo/actions/runs/48066519010) and PR run [#48066530930](https://github.com/ashrafhanfy1988-svg/virifixo/actions/runs/48066530930) passed: 27 tests, 0 failures; production dependency audit reported 0 vulnerabilities at run time and SBOM generation/upload succeeded.
- Official reference: https://developers.google.com/youtube/terms/branding-guidelines. The source implementation follows the placement/link principles, but final visual confirmation of minimum size, contrast, rendering, and actual image loading still requires a hosted browser check. Do not claim YouTube approval or endorsement.


## 31. YouTube Terms acceptance and user-consent requirement (2026-12-08)

- VIRIFIXO Terms now explicitly state that by using the YouTube API-powered verification feature, users agree to be bound by the linked YouTube Terms of Service. The statement and link are provided in English and Arabic.
- The YouTube verification handler already blocks requests unless the user checks the consent box. The consent area links to the Privacy Policy, VIRIFIXO Terms, and YouTube Terms of Service.
- Regression tests now protect both the explicit contractual statement and the UI consent gate. Hosted browser confirmation of the displayed wording and checkbox flow remains outstanding.
- Official policy basis: YouTube Developer Policies, Section III.A.1 (API Client Terms of Use and Privacy Policies): https://developers.google.com/youtube/terms/developer-policies
