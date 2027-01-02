# VIRIFIXO — Real Verification Engine Integration Decision
Date: 2 January 2027
Branch: engineering/real-engine-integration-2027-01-02
Base: acquisition/live-recheck-2027-01-02
Status: engineering decision and integration gates; no production code or service changed.

## Product objective
VIRIFIXO must produce evidence-backed, pre-open recommendations. A report is not a certificate and must never imply that an unsupported check passed. Every result is scoped to the exact input, engine, engine version, timestamp, and coverage actually tested.

## Non-negotiable separation of domains
1. File malware scanning: examines file bytes/content with a malware engine and current signatures. This does not establish whether a URL is phishing or whether media is AI-generated.
2. URL and phishing analysis: examines URL structure, destination/reputation, redirects and, only where explicitly supported, page content. This does not scan a downloaded file or classify media authenticity.
3. AI-generated/manipulated media analysis: analyzes actual image, video or audio content with validated models. URL reputation, EXIF, hashes, C2PA presence, and public platform metadata are not AI detectors.
4. Provenance (C2PA): validates signed provenance manifests and claims when present. It is not a general AI detector and does not prove that depicted events are true.
5. Publisher/source metadata: public platform metadata is attribution context, not identity proof or ownership verification.

## Current repository audit (read-only)
- The reviewed Render `server.js` on the acquisition/live-recheck branch registers YouTube `/api/verify`; it does not register a SafeLink, antivirus, or AI-media detection endpoint.
- The isolated `feat/safelink-phishtank-check-2026-12-31` branch contains a SafeLink API integration that requires explicit consent before sending the submitted URL to PhishTank. Its tests distinguish active verified phishing, inactive records, unverified matches, no match, and provider outage. This is branch-level code and test evidence only; it is not evidence of deployment or production activation.
- The local SafeLink analyzer is URL-text heuristics only. It explicitly does not perform DNS, reputation, malware, certificate, page-content, redirect-following, or antivirus checks.
- The isolated unified engine registry adapts SafeLink, QR Shield and document review, while returning NOT_TESTED for AI media detection, malware scanning and C2PA. It is an integration foundation, not proof those engines exist.
- The AI-media detection plan states that no AI image/video detector is connected. AI detection must remain NOT_ANALYZED until a model is selected, benchmarked and validated.
- A ClamAV Android/Bionic feasibility build succeeded in CI, but its Termux runtime dependencies/RUNPATH and package size make it unsuitable for direct inclusion in the compact Android APK. It was not integrated into VIRIFIXO and has no physical-device EICAR/benign-corpus acceptance evidence. Do not bundle it as-is.
- C2PA Android is a provenance candidate only. The separately recorded experimental fixture checks do not turn it into a deepfake detector or proof of scene truth.
- No production Render, Cloudflare, GitHub Pages, YouTube API key/quota/review, Google Cloud, or Play Store settings were changed in this work.

## Engine registry contract
Each check must return:
- id, domain, engineName, engineVersion (or explicit unknown), status, checkedAt;
- inputScope and coverage (what bytes/URL/frames/audio were actually inspected);
- evidence (structured indicators, provider record reference where safe, hashes where useful);
- limitations and nextAction;
- privacyMode (local, external-consented, or public-platform-metadata);
- failureReason when status is ERROR or NOT_CHECKED.

Allowed status vocabulary:
- CONFIRMED_THREAT: a defined, validated source confirms a threat within its stated scope.
- RISK_INDICATORS: one or more defined indicators require caution, without claiming a confirmed threat.
- NO_MATCH_IN_CHECKED_SOURCES: a check completed and found no match in the named source; never translate to SAFE.
- NO_OBVIOUS_FLAGS: local heuristic completed without obvious flags; never translate to SAFE.
- INCONCLUSIVE: evidence conflicts or is insufficient.
- NOT_TESTED: no applicable engine ran.
- NOT_CHECKED: a check was not performed, consent was absent, or an upstream provider was unavailable.
- ERROR: the engine ran but failed unexpectedly.

The overall recommendation is risk-based and conservative. A high-confidence confirmed threat can produce AVOID. A lower-confidence indicator can produce CAUTION / DO NOT OPEN UNTIL REVIEWED. A report with missing critical engines must say CHECKS INCOMPLETE and must not issue a blanket SAFE recommendation.

## Integration phases

### Phase 1 — unify existing local analyzers and evidence contract
- Reconcile the SafeLink and QR Shield adapters with the latest Android and web report flows.
- Keep SafeLink URL text analysis local by default; never open a submitted destination.
- Keep QR image decoding local; if decoding is unsupported, return NOT_CHECKED.
- Preserve per-input report isolation: image, video, YouTube, URL and QR results must not leak across checks.
- Add contract tests for every status and verify Arabic RTL / English LTR output.
- Do not label the local heuristic as phishing detection or malware scanning.

### Phase 2 — optional external URL reputation, explicit consent
- Rebase/review the PhishTank integration against the current backend before reuse.
- Send only the URL needed for the selected reputation lookup, only after clear user consent.
- Redact query parameters and tokens in logs and reports; do not retain submitted URLs unnecessarily.
- Add strict outbound destination controls, request timeouts, response-size limits, rate limiting, provider outage handling and tests.
- Distinguish active verified records, inactive records, unverified records, no-match, and provider unavailable.
- No-match means only that the provider returned no matching record; it does not mean safe.
- No paid API, billing, or service activation without separate approval.

### Phase 3 — actual local malware scanning feasibility
- Do not bundle the current Termux ClamAV artifact.
- Compare a compact, maintained, legally compatible, non-root engine suitable for the Android app sandbox and browser/desktop workflows.
- If no engine meets APK size, memory, CPU, update, licensing and offline requirements, keep malware status NOT_SCANNED rather than shipping a weak substitute.
- Acceptance requires EICAR positive, benign corpus negative, malformed/oversized archive handling, stale/missing signature database handling, update integrity, and Samsung Galaxy A16 Android 16 measurements.
- The scan must report the exact file scope. It cannot claim whole-device scanning.

### Phase 4 — provenance and AI media detection
- Evaluate C2PA manifest/signature validation as a separate provenance engine, with valid, invalid/tampered, absent, unsupported and error fixtures.
- Keep C2PA issuer claims distinct from verified real-world identity.
- Evaluate at least two candidate image/video/audio detectors against a sealed holdout corpus.
- Split real, fully generated and AI-edited media; include recompression, crops, screenshots, transcoding and difficult negatives.
- Measure false-positive rate, precision/recall, calibration, per-generator performance, frame/audio coverage, latency and memory.
- Video classification must use validated temporal coverage; one sampled frame cannot classify an entire video.
- No detector is user-facing until a documented acceptance threshold is passed. Otherwise status remains NOT_ANALYZED.

### Phase 5 — report recommendation and pre-open gate
- The report must present the recommended action first, then findings, evidence, coverage and limitations.
- A warning should identify which check produced it; do not conflate file, URL, media authenticity, provenance, and publisher data.
- Do not automatically open a URL or media item after analysis.
- Any future in-app preview/open gate must require explicit user action and clearly state what was and was not checked.

## Minimum test matrix
| Input | File malware | URL/phishing | AI media | Provenance | Expected reporting |
|---|---|---|---|---|---|
| Local JPEG | scan exact file if real engine exists | not applicable unless URL supplied | image detector only if validated | C2PA if present | independent statuses |
| Local MP4 | scan exact file if real engine exists | not applicable unless URL supplied | temporal video detector; audio only if supported | C2PA if present | frame/audio coverage explicit |
| URL | no file scan | local heuristics plus optional consented reputation | not applicable | not applicable | no-match is not safe |
| QR payload | no file scan | analyze decoded URL; optional consented reputation | not applicable | not applicable | never auto-open |
| YouTube URL | no stream/file scan | inspect only submitted URL unless separate link input supplied | no detector unless actual media acquired and analyzed under allowed workflow | platform metadata is not C2PA | public metadata only |
| Unsupported/corrupt input | NOT_CHECKED/ERROR | NOT_CHECKED | NOT_ANALYZED | NOT_CHECKED | never green |

## Release gates
- Unit and API tests pass.
- Security review covers SSRF, DNS rebinding, redirect handling, credential/token leakage, abuse/rate limits and provider failure.
- Local privacy boundary is verified; external checks are consent-gated and documented.
- Physical-device acceptance is recorded for the exact APK version, versionCode and SHA-256.
- Preview runtime tests prove that each report corresponds to the latest input and the actual engine output.
- No production deployment, main merge, YouTube API/configuration change, billing, Play Store submission, or external outreach is included in this branch.

## Immediate implementation order
1. Review/reconcile the existing unified registry and PhishTank branches against the current acquisition branch; do not merge either branch wholesale.
2. Add a shared evidence/result contract and tests before adding new scanner claims.
3. Integrate only the local SafeLink/QR checks that pass report-isolation and regression tests.
4. Validate the optional PhishTank consent flow in an isolated API test environment.
5. Continue malware-engine feasibility without bundling the current ClamAV build.
6. Start AI detector benchmarking as a separate, evidence-driven workstream.


## Privacy-preserving phishing reputation path (new research)
- Do not use the PhishTank per-URL `/checkurl/` API for submitted user links unless the user separately authorizes it; that API transmits the submitted URL to PhishTank.
- Preferred alternative to evaluate: download PhishTank's verified-online CSV/JSON database on an explicit database-update action, then perform exact URL/hash matching locally on the user's device. The database files are documented as updated hourly; app-key registration permits more frequent/unlimited HEAD ETag checks, while unauthenticated downloads are limited to a few per day.
- This approach sends no user-submitted URL to PhishTank; only a request for the public database is made. It still requires clear disclosure that the app contacts PhishTank to refresh threat data.
- PhishTank states that its data/API are free and that commercial and non-commercial API use is permitted. Verify the current Terms of Use, feed format/size, CORS or Android download behavior, and attribution before shipping.
- Sources: https://phishtank.net/developer_info.php ; https://phishtank.org/faq.php ; https://phishtank.org/api_info.php
- Status: research candidate only. No feed has been downloaded, no app key has been registered, and no external URL lookup has been enabled.
