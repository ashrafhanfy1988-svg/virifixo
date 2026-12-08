# VIRIFIXO 5.6 — Staging and release checklist

This checklist covers the Staging-isolation extension on branch `review/staging-api-isolation` and Draft PR #7, based on `review/youtube-api-hardening` (PR #6).
It is a preparation document only. It does not authorize merging, changing the production Render service, or publishing the GitHub Pages site.

## Current verified state

- Latest fully inspected PR #7 CI run: [#47990365258](https://github.com/ashrafhanfy1988-svg/virifixo/actions/runs/47990365258) passed on code-bearing review commit `b22b38d963d4f7c0f7051cab3436ce8c687a0859`; 7 integration tests passed, 0 failed, 0 skipped; `npm audit --omit=dev` reported 0 production dependency vulnerabilities.
- Test environment: Node.js 20.20.2 / npm 10.8.2, no YouTube API key, no outbound YouTube API call.
- Production `main` branch: unchanged by this review branch.
- Later documentation-only commits are not covered by a separately confirmed CI run; no application source changes were made after the CI-tested code-bearing commit.
- Production Render service: not changed.
- Public GitHub Pages site: not changed.
- Live YouTube API and live Render tests: not yet performed.

## Before any staging test

1. Confirm the owner approves a separate staging service or another isolated test environment.
2. Confirm the environment will not replace or redeploy the production Render service.
3. Configure the separate staging service from branch `review/staging-api-isolation`, with the repository's normal Node start command.
4. Add `YOUTUBE_API_KEY` only through the hosting provider's secret/environment-variable interface. Never paste it into a ticket, commit, URL, browser console, or log.
5. Keep staging access limited and use only public test video/channel URLs.
6. Confirm the service is configured for one instance during the in-memory rate-limit test. Multiple instances require a shared rate-limit store.

## Staging verification sequence

1. Open `/` and confirm service name, API version `5.6`, and `configured: true`. Do not expose the key.
2. Open `/health` and confirm HTTP 200 and `ok: true`.
3. Submit one known-public YouTube video URL through the VIRIFIXO interface.
4. Submit one known-public YouTube channel URL through the interface.
5. Confirm unavailable/private/deleted resources return a clear response and do not produce a false verification claim.
6. Confirm quota/rate-limit errors are shown as safe, understandable messages.
7. Confirm the browser network response contains no API key.
8. Confirm application logs do not contain API keys, full upstream URLs, or raw upstream exception messages.
9. Confirm the public interface and local image/video analysis still work as expected.
10. Confirm the rate limit returns HTTP 429 with `Retry-After` after 30 requests from the same client within 15 minutes. Do this only in staging.

## Release gate

Do not merge PR #7 (or its prerequisite PR #6) or deploy Production until all of the following are explicitly reviewed:

- Isolated CI checks pass.
- Staging root and health checks pass.
- Live public video and channel checks pass.
- No API key or sensitive request data appears in browser output or logs.
- Rate-limit behavior is acceptable for the expected user traffic.
- The owner reviews the final PR diff and explicitly approves merging and production deployment.

## Rollback

If a staging test fails, stop staging traffic and inspect the staging logs without exposing secrets. Production remains unaffected because this checklist does not change the production service.

If a later, separately approved production release fails, redeploy the last known-good production commit through the hosting provider's deployment controls. Do not delete or rotate the API key as a first response unless there is evidence it was exposed.

## Known limitation

The current rate limiter is in-memory and per application instance. It is suitable only as a lightweight single-instance demo safeguard. A multi-instance deployment needs a shared store (for example Redis) and a separately reviewed implementation.


## Additional security review notes (updated 2026-12-08)

- CORS is environment-scoped: Production retains its existing GitHub Pages origin; Staging allows only the exact `STAGING_ALLOWED_ORIGIN` value when `VIRIFIXO_ENVIRONMENT=staging`. An unset Staging origin fails closed. This behavior is covered by CI tests, not yet by a live browser test.
- The API currently sets Express `trust proxy` to `1`. This assumes the hosting path always places exactly one trusted proxy in front of the app. Verify the actual Render ingress path and whether direct-origin access is possible before relying on client-IP rate limiting. The local test environment cannot prove Render's proxy topology.
- The public page self-hosts ExifReader 4.57.0 under `public/vendor/`, with the upstream MPL-2.0 licence text retained. The application script has been moved to same-origin `public/app.js`; a baseline meta CSP is active. Broader image/style/media/font/connect source restrictions and browser acceptance remain outstanding.
- CI now runs `npm audit --omit=dev` as a separate step. PR #7 run #47989466768 reported 0 production dependency vulnerabilities and 7 passing integration tests on the review branch head at that time. This is a time-specific CI result, not a live deployment test. Review any future findings before changing package versions or the lockfile; no dependency upgrades are included in this review.
- The bounded in-memory rate limiter no longer evicts active client buckets when the store is full; new client buckets are temporarily rejected instead. A dedicated integration test for this behavior passed in PR #7 CI. The limiter remains per-process and is not a shared multi-instance control.
- This CI audit checks the lockfile's production dependency tree at run time. It is not a substitute for continuous Dependabot alerts or a periodic dependency review.

## Frontend hardening follow-up (2026-12-08)

- API endpoint construction now rejects non-HTTPS URLs, embedded credentials, query strings, fragments, and empty hostnames; Staging still rejects the known Production Render host.
- Untrusted API text entity decoding no longer uses `innerHTML`; a bounded named/numeric entity decoder is used instead.
- Regression tests cover these code paths.
- CI run [#48050982862](https://github.com/ashrafhanfy1988-svg/virifixo/actions/runs/48050982862) passed on code commit `c4e2e350460d772e741b6f8d64b8ecb886cfa53a`: 8 tests passed, 0 failed, 0 skipped; production dependency audit reported 0 vulnerabilities.
- This does not close broader browser security testing. ExifReader is self-hosted and version-pinned; the baseline CSP is active but incomplete. Verify the vendor bundle against upstream v4.57.0 during release preparation.
- The above CI evidence is not a live Staging test, browser security assessment, or penetration test.


### ExifReader replacement (2026-12-08)

- Replaced ExifReader 4.25.0 CDN script with locally hosted `public/vendor/exif-reader-4.57.0.js`.
- Added the upstream MPL-2.0 licence text beside the asset.
- Added CI assertions for the versioned local script and licence file. Confirm the next CI run passes before treating this item as verified.
- The change is confined to the review branch; it has not been deployed to GitHub Pages.

**CI verification:** Run [#48051469864](https://github.com/ashrafhanfy1988-svg/virifixo/actions/runs/48051469864) passed on 2026-12-08 with 9/9 tests, 0 failures, 0 skipped; production dependency audit reported 0 vulnerabilities. This confirms repository checks only, not live deployment or browser acceptance.


### Baseline CSP and application script extraction (2026-12-08)

- The inline application script was moved to same-origin `public/app.js`.
- `public/index.html` now applies a limited meta CSP: `script-src 'self'; object-src 'none'; base-uri 'self'; form-action 'self'`.
- No inline event-handler attributes were found in the reviewed page. Automated assertions cover the extracted script and policy.
- This is not a complete CSP: image/style/font/media/connect sources are not yet restricted, and `frame-ancestors` cannot be enforced from a meta element. Verify in supported browsers before any release.

**Latest review-branch CI:** Run [#48051818833](https://github.com/ashrafhanfy1988-svg/virifixo/actions/runs/48051818833) passed with 10/10 tests, 0 failures, 0 skipped; production dependency audit reported 0 vulnerabilities. Browser-level CSP behavior and representative cross-format ExifReader acceptance remain items; a controlled JPEG metadata fixture now passes in CI.

**Vendor provenance / runtime:** ExifReader 4.57.0 local bundle matches upstream tag `v4.57.0` by identical Git blob SHA `24780393508fa5004c818d76b59292c117e05fbe`. A Node smoke test verifies the `load` and `loadView` exports. CI run [#48053022677](https://github.com/ashrafhanfy1988-svg/virifixo/actions/runs/48053022677) completed successfully with 12/12 tests. CI action runtime is now Node 24 using checkout/setup-node v7; no Node 20 deprecation warning was observed.


### ExifReader 4.57.0 and metadata-range regression (2026-12-08)

- Updated the self-hosted bundle to upstream 4.57.0; local bundle and MPL-2.0 licence match the upstream tag by identical Git blob SHA values.
- The browser parser uses `expanded:true`, `includeOffsets:true`, and `length:"auto"` together, as required by ExifReader.
- A generated JPEG File fixture verifies Make, Model, DateTimeOriginal, and Software extraction through `length:"auto"`.
- CI run [#48052697574](https://github.com/ashrafhanfy1988-svg/virifixo/actions/runs/48052697574) passed 12/12 tests, with 0 failures/skips and 0 production dependency vulnerabilities.
- Continue browser testing and cross-format validation before release; this CI test does not prove all camera formats or browsers.

### EXIF injection regression and API security headers (2026-12-08)

- Added a JPEG fixture with an HTML-like EXIF ImageDescription payload. The parser returns it as data, and the report rendering path uses `textContent`; browser execution testing remains outstanding.
- API responses now include a restrictive Permissions-Policy. HSTS is emitted only when the request is secure; tests cover plain HTTP and trusted-proxy HTTPS signaling.
- CI run [#48053022677](https://github.com/ashrafhanfy1988-svg/virifixo/actions/runs/48053022677) passed 12/12 tests with 0 failures/skips and 0 production dependency vulnerabilities.


**Latest code validation:** CI run [#48053022677](https://github.com/ashrafhanfy1988-svg/virifixo/actions/runs/48053022677) includes the EXIF ImageDescription markup-like fixture and API response-header tests; 12/12 tests passed and `npm audit --omit=dev` reported 0 production dependency vulnerabilities.

### Standalone report window protection (2026-12-08)

- The report popup clears `window.opener` and applies a no-script CSP in its static document.
- CI checks these controls in the report-generation code. Manual browser popup/report acceptance remains pending.
- Latest code CI run [#48053431591](https://github.com/ashrafhanfy1988-svg/virifixo/actions/runs/48053431591) passed 12/12 tests; production npm audit reported 0 vulnerabilities.

### Expanded frontend CSP resource allowlist (2026-12-08)

- The page now sets `default-src 'self'`, same-origin scripts, inline styles required by the existing page, image sources for same-origin/local previews and HTTPS thumbnails, local blob media previews, same-origin/data fonts, and a Render-only API connection allowlist. It blocks objects and frames.
- CI run [#48054098468](https://github.com/ashrafhanfy1988-svg/virifixo/actions/runs/48054098468) passed 12/12 tests, 0 failed, 0 skipped; production npm audit reported 0 vulnerabilities.
- The HTTPS image allowance is broader than ideal because YouTube thumbnail hosts may vary. Narrow it after confirming actual thumbnail hostnames. Add a future staging API origin explicitly if it is not hosted on Render.
- Meta CSP cannot enforce `frame-ancestors`; browser-level acceptance and response-header controls on a future hosting platform remain outstanding.

### Local media lifecycle and file parser fixtures (2026-12-08)

- New file selection now clears/revokes previous media resources and report state before validating the new file. Late load events from older selections are ignored; media decode failures and invalid video metadata are surfaced.
- Added PNG-without-EXIF and corrupt-image parser fixtures alongside the existing EXIF-bearing JPEG regression fixture.
- CI run [#48054864574](https://github.com/ashrafhanfy1988-svg/virifixo/actions/runs/48054864574) passed 15/15 tests; production npm audit reported 0 vulnerabilities. A later code/test commit extends assertions for invalid-selection cleanup and requires a fresh CI result.
- Browser-level acceptance remains pending; CI does not prove browser decoding or large-file memory behavior.

**Latest verified media-selection code:** CI run [#48055044146](https://github.com/ashrafhanfy1988-svg/virifixo/actions/runs/48055044146) on commit `2870104383d15d961c6504bf71e53926f13fc31c` passed 15/15 tests, 0 failed, 0 skipped; production npm audit reported 0 vulnerabilities. The run includes the PNG-without-EXIF fixture, corrupt-file rejection, and stale media-selection cleanup assertions.

### Video frame extraction lifecycle (2026-12-08)

- Frame extraction now validates loaded media, dimensions and readiness; bounds seek waits; invalidates work when the selected file changes; clears partial frames on failure; and restores playback position when the same file remains selected.
- Regression coverage passed in CI run [#48056315511](https://github.com/ashrafhanfy1988-svg/virifixo/actions/runs/48056315511): 16/16 tests, 0 failed, 0 skipped; production npm audit reported 0 vulnerabilities.
- Browser acceptance remains required for real codecs, seeking behavior, memory use and PDF printing.

### Image report isolation (2026-12-08)

- [x] Bind asynchronous EXIF analysis to the exact selected file/object URL and invalidate stale work when selection/reset changes.
- [x] Prevent stale EXIF completion from generating a report or changing controls for a newer selection.
- [x] Verify image report preview uses the exact file URL that was analyzed.
- [x] Add regression assertions for the selection-generation guard and report source identity.
- [ ] Manually test rapid image switching while EXIF parsing is in progress in supported desktop/mobile browsers.
- [ ] Confirm print layout, print-preview image loading, browser/OS Save as PDF, cancellation, and popup behavior. The current “Save as PDF” button opens the browser print dialog; it does not download a generated PDF directly.

### Local video report (2026-12-08)

- [x] Generate a separate report only after all five sample frames are extracted successfully.
- [x] Include selected file properties, browser-readable duration/dimensions, sample frames, sample timestamps, and report timestamp.
- [x] Guard report generation against changed file selections and incomplete frame/timestamp arrays.
- [x] Render report metadata and labels using text nodes; keep image, video, and YouTube reports separate.
- [x] Add print-only video report layout and print / browser Save as PDF actions.
- [ ] Manually verify frame images and print pagination in supported desktop/mobile browsers.
- [ ] Verify browser/OS Save as PDF, cancellation, and print-dialog behavior. The button opens the browser print dialog; no direct PDF download is generated.


## Latest verification superseding earlier CI snapshots (2026-12-08)

- Review branch head: `d859d2b60ccb4dbb966dd328273c31fd84c20805`.
- GitHub Actions run [#48059685667](https://github.com/ashrafhanfy1988-svg/virifixo/actions/runs/48059685667) completed successfully.
- Node.js 24 / npm 11.19.1; 18 integration tests passed, 0 failed, 0 skipped.
- `npm audit --omit=dev` reported 0 vulnerabilities in the production npm dependency tree at run time.
- YouTube API calls explicitly reject unexpected redirects; the regression test verifies redirect rejection and the API-key header.
- The workflow ran with an empty `YOUTUBE_API_KEY`; no live YouTube API or Render call was made.
- This is isolated CI evidence only. Hosted Staging, live browser/CORS behavior, actual Render proxy topology, and live YouTube acceptance remain pending.


## Latest hardening and supply-chain verification (2026-12-08)

- [x] Validate proxy-hop and rate-limit bucket configuration at server startup; invalid values fail closed.
- [x] Enforce canonical YouTube URL path shapes and video ID length.
- [x] Restrict YouTube thumbnail loading to exact trusted HTTPS hosts.
- [x] Narrow image CSP to the exact supported thumbnail hosts.
- [x] Generate a production-only CycloneDX SBOM in CI and upload the artifact.
- [x] Final isolated CI run [#48061892120](https://github.com/ashrafhanfy1988-svg/virifixo/actions/runs/48061892120): 20 tests passed, 0 failed, 0 skipped; production npm audit reported 0 vulnerabilities; SBOM artifact upload succeeded.
- [ ] Provision a separate Staging service and exact Staging origin; configure `STAGING_ALLOWED_ORIGIN` and frontend Staging settings without Production secrets.
- [ ] Replace the Render wildcard in `connect-src` with exact API origins after the Staging hostname is known.
- [ ] Verify actual Render ingress topology and set the narrowest correct `TRUST_PROXY_HOPS`.
- [ ] Run live browser CORS/CSP, YouTube API, and Staging-vs-Production network acceptance tests.
- [ ] Complete independent penetration testing and recovery exercises before production release.


## Local video resource guard and latest CI (2026-12-08)

- [x] Bound both width and height of local video frame canvases to 480 px maximum.
- [x] Add regression coverage for portrait and landscape frame sizing.
- [x] Latest CI [#48062469744](https://github.com/ashrafhanfy1988-svg/virifixo/actions/runs/48062469744): 21 tests passed, 0 failed; production audit reported 0 vulnerabilities at run time; production CycloneDX SBOM generated and uploaded.
- [ ] Provision separate Staging service and exact hostname; prove network-level isolation from Production.
- [ ] Verify actual Render ingress topology and configure the narrowest correct proxy-hop count.
- [ ] Perform live browser CORS/CSP and YouTube API acceptance tests.
- [ ] Complete independent penetration testing, load/availability testing, and disaster-recovery exercises.


## Local media data-flow review (2026-12-08)

- [x] Add regression coverage preventing network upload APIs from appearing in the local media-processing path.
- [x] Confirm the current YouTube verification request sends only verification type and YouTube URL; image/video file bytes are not included in that request.
- [x] Latest CI [#48062730269](https://github.com/ashrafhanfy1988-svg/virifixo/actions/runs/48062730269): 22 tests passed, 0 failed; production dependency audit reported 0 vulnerabilities at run time; production CycloneDX SBOM generated and uploaded.
- [ ] Perform deployed-browser network capture to verify local file bytes never leave the browser under the hosted build.
- [ ] Provision separate Staging service and exact hostname; prove network-level isolation from Production.
- [ ] Verify Render ingress topology, run live YouTube API acceptance, and test browser CORS/CSP.
- [ ] Complete independent penetration testing, load/availability testing, and disaster-recovery exercises.


## CI supply-chain hardening (2026-12-08)

- [x] Pin actions/checkout, actions/setup-node, and actions/upload-artifact to full commit SHAs verified against the upstream GitHub tag references.
- [x] Keep persist-credentials: false on checkout.
- [x] Enforce contents: read at workflow and job level.
- [x] Add regression coverage that fails if the workflow reverts to floating version tags or broadens the reviewed permissions.
- [x] Push CI run [#48063813018](https://github.com/ashrafhanfy1988-svg/virifixo/actions/runs/48063813018) and PR CI run [#48063822325](https://github.com/ashrafhanfy1988-svg/virifixo/actions/runs/48063822325) completed successfully; production dependency audit and CycloneDX SBOM generation/upload succeeded.
- [ ] Continue monitoring upstream action security advisories and deliberately update pinned SHAs after release verification.
- [ ] Hosted Staging, live YouTube API acceptance, browser network capture, CORS/CSP runtime checks, proxy-topology verification, independent penetration testing, and recovery/load exercises remain outstanding.
- [ ] No merge or deployment is authorized by these CI results.


## Strict Content Security Policy frontend hardening (2026-12-08)

- [x] Move the main page stylesheet from the HTML document into same-origin `public/styles.css`.
- [x] Remove all inline `style` attributes from `public/index.html` and remove the embedded style block.
- [x] Tighten the page CSP from `style-src 'self' 'unsafe-inline'` to `style-src 'self'`.
- [x] Replace JavaScript inline display-style mutations with class-based visibility toggles to remain compatible with the stricter policy.
- [x] Add regression tests for the strict CSP, external stylesheet, absence of inline style attributes, and class-based visibility.
- [x] Push CI [#48064736439](https://github.com/ashrafhanfy1988-svg/virifixo/actions/runs/48064736439) and PR CI [#48064745056](https://github.com/ashrafhanfy1988-svg/virifixo/actions/runs/48064745056) passed; 24 tests passed, 0 failed. Production dependency audit and SBOM generation/upload succeeded.
- [ ] Verify CSP behavior in a real browser against the hosted review/staging environment; static regression tests do not replace runtime browser validation.


## API response security policy (2026-12-08)

- [x] Add an HTTP Content-Security-Policy header to API responses: `default-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'`.
- [x] Extend the HTTP integration test to assert the exact CSP response header.
- [x] Push CI [#48065084416](https://github.com/ashrafhanfy1988-svg/virifixo/actions/runs/48065084416) and PR CI [#48065093386](https://github.com/ashrafhanfy1988-svg/virifixo/actions/runs/48065093386) passed; 24 tests passed, 0 failed; production audit and SBOM generation/upload succeeded.
- [ ] Verify actual response headers on the hosted Staging endpoint once an independently isolated Staging environment is provisioned.


## Secondary public-page CSP hardening (2026-12-08)

- [x] Move inline styles from Privacy Policy, Terms of Service, and Technical Review Guide pages into same-origin external CSS files.
- [x] Add strict page-level CSP to all three pages, including `style-src 'self'`; remove all inline style attributes and embedded style blocks.
- [x] Add regression coverage across all public information pages. Push CI [#48065556916](https://github.com/ashrafhanfy1988-svg/virifixo/actions/runs/48065556916) and PR CI [#48065569250](https://github.com/ashrafhanfy1988-svg/virifixo/actions/runs/48065569250) passed: 25 tests, 0 failures; dependency audit and SBOM generation/upload succeeded.
- [ ] Browser-level checks of all page styles and CSP behavior remain required on the hosted review/staging site.


## YouTube API data presentation and branding review (2026-12-08)

- [x] Preserve YouTube's returned ISO 8601 video duration string; do not convert it into a locally derived seconds value.
- [x] Remove app-generated completeness counts/status logic based on returned API fields; use a neutral completion message and display available values.
- [x] Add regression coverage. Push CI [#48066036820](https://github.com/ashrafhanfy1988-svg/virifixo/actions/runs/48066036820) and PR CI [#48066051709](https://github.com/ashrafhanfy1988-svg/virifixo/actions/runs/48066051709) passed: 26 tests, 0 failures.
- [ ] Review and add the appropriate official YouTube logo beside the API component using an approved official asset; ensure it links to YouTube content and is not combined with the VIRIFIXO product name.
- [ ] Complete a full UI attribution check against the current YouTube Branding Guidelines.


## Official YouTube attribution implementation (2026-12-08)

- [x] Add the official YouTube standard logo asset from Google Developers beside the YouTube API verification component, not beside the VIRIFIXO product identity.
- [x] Make the logo clickable and link it to YouTube; keep the logo on a solid white background without altering the asset.
- [x] Restrict CSP image loading to the exact `https://developers.google.com` origin for the official logo, retaining the exact YouTube thumbnail host allowlist.
- [x] Disclose the external logo image request in the English and Arabic Privacy Policy.
- [x] Add regression coverage for the official asset URL, placement/link, CSP allowlist, and privacy disclosure.
- [x] Push CI [#48066519010](https://github.com/ashrafhanfy1988-svg/virifixo/actions/runs/48066519010) and PR CI [#48066530930](https://github.com/ashrafhanfy1988-svg/virifixo/actions/runs/48066530930) passed: 27 tests, 0 failures; dependency audit and SBOM generation/upload succeeded.
- [ ] Perform hosted browser visual checks for logo dimensions, contrast, correct placement, and actual image loading before describing branding review as complete.


## YouTube API user-consent and Terms alignment (2026-12-08)

- [x] VIRIFIXO Terms now explicitly state that use of the YouTube API-powered feature constitutes agreement to the linked YouTube Terms of Service, in English and Arabic.
- [x] The verification UI requires the user to check the consent box before sending a YouTube API request; the box links to the Privacy Policy, VIRIFIXO Terms, and YouTube Terms.
- [x] Added regression tests for the explicit contractual statement and active consent gate.
- [ ] Confirm the updated Terms page and consent wording in a hosted browser review before final submission to YouTube.
