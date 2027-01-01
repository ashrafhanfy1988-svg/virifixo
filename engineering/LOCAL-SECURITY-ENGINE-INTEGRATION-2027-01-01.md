# VIRIFIXO Local Security Engine Integration — Engineering Decision Record
Date: 2027-01-01
Branch: spike/local-security-engines-2027-01-01
Status: feasibility and integration gates; no engine is claimed integrated.

## Product priority
The three decision-critical capabilities are:
1. File malware scanning.
2. AI-generated / manipulated image, video, and audio assessment.
3. Device/account compromise signals, with a strict distinction between device security posture and identifying an attacker.

The existing SafeLink/QR URL parser is a local heuristic only. It does not query DNS, reputation, destination content, certificates, or antivirus services. SHA-256 is an evidence fingerprint, not a malware verdict.

## Hard privacy and release constraints
- Selected local media remains on-device. Do not upload file bytes, extracted frames, audio, QR payloads, or private URLs to third parties.
- No paid services, API credits, subscriptions, or external scanning providers.
- No main-branch merge, production deployment, YouTube API/configuration change, or external company outreach from this spike.
- A feature is not exposed as a successful scan until a real engine/model ran, its version and database/model version are recorded, and its result is attached to the exact file/report ID.
- Engine missing, signatures stale, unsupported format, timeout, or partial scan must produce NOT SCANNED / INCOMPLETE, never CLEAN / SAFE.
- Keep per-report isolation across YouTube, local image/video, SafeLink and QR.

## Malware engine decision
### Candidate A: ClamAV / libclamav
ClamAV is an actual open-source antivirus toolkit with a native scanning engine, command-line scanner, daemon, and signed signature databases. It is a candidate for a device-local file-scanning proof of concept, but the official project documentation describes Linux real-time protection and does not provide a ready-made Android/Capacitor integration.
Official references:
- https://docs.clamav.net/
- https://docs.clamav.net/manual/Usage/Scanning.html
- https://docs.clamav.net/manual/Development/libclamav.html
- https://docs.clamav.net/manual/Signatures.html

Required spike before integration:
- Establish whether libclamav can be built reproducibly for Android arm64-v8a with the current NDK and all required dependencies.
- Measure APK/AAB size, memory, CPU, scan throughput, archive limits, and signature database storage/update costs.
- Verify signature database authenticity/update path and offline behavior.
- Check GPLv2 obligations and distribution implications before bundling.
- Scan only user-selected files through Android's Storage Access Framework; never claim whole-device or other-app-private-data scanning.

### Candidate B: YARA-X
YARA-X is a Rust pattern-matching engine. It can add curated file-pattern rules and triage indicators, but it is not a replacement for a full antivirus engine and a no-match result must not be called virus-free.
References:
- https://docs.rs/yara-x/latest/yara_x/
- https://github.com/VirusTotal/yara-x

Potential role: optional secondary rule-based evidence layer after Android native build, rule provenance, false-positive tests, and update mechanism are validated.

## AI / deepfake decision
- No single universal AI detector is accepted as reliable for every image, video, and audio source.
- Evaluate candidate models against a reproducible benchmark and held-out datasets before selecting one. DeepfakeBench documents standardized comparison of multiple image/video detectors and datasets:
  https://github.com/SCLBD/DeepfakeBench
  https://arxiv.org/abs/2307.01426
- Do not deploy a research model based only on a model-card claim. Record model license, supported media types, preprocessing, training/evaluation domains, thresholds, calibration, false-positive and false-negative rates, hardware requirements, and robustness after social-media recompression.
- First practical milestone: local C2PA Content Credentials parsing/validation where supported. C2PA is provenance evidence, not a general AI detector or truth detector. Missing credentials do not mean content is AI-generated or fake.
  References:
  https://spec.c2pa.org/specifications/specifications/2.3/explainer/Explainer.html
  https://c2pa.org/faqs/
- OpenAI's provenance documentation also explicitly says supported provenance signals are not a general-purpose detector for all AI systems:
  https://developers.openai.com/api/docs/guides/content-provenance

## Device / account intrusion decision
- A normal Android application runs in an application sandbox and cannot inspect other apps' private data. Android 11+ also filters visibility of installed apps by default.
  References:
  https://source.android.com/docs/security/app-sandbox
  https://developer.android.com/training/package-visibility
- Therefore do not promise to find "the hacker", inspect all installed apps, read other apps' sessions, or detect account compromise from a media URL.
- A separate, user-consented Device Security Posture module may report limited observable settings/signals (for example, OS security patch level, app integrity, enabled developer/debug settings where accessible, and user-authorized account security events through official account providers). Each signal must name its source and limitations. No secret tracking or credential collection.

## Implementation order and acceptance gates
1. Build a reproducible ClamAV Android arm64 feasibility prototype in an isolated branch. No app UI success state until a real EICAR test-file positive result, clean benign corpus negative results, archive handling tests, timeouts, and signature version reporting pass.
2. Evaluate YARA-X only as an additional rule layer, with curated signed/versioned rules and explicit "rule indicators" wording.
3. Add local C2PA provenance inspection for supported image/video/document types, including valid/invalid/absent/unsupported states. Do not label absent credentials as AI.
4. Benchmark at least two candidate AI-media detectors on held-out data before choosing one. Start with images; video and audio require separate validated pipelines.
5. Design a privacy-preserving device posture module separately from file/media checks.
6. Add integration tests proving every report shows the engine/model, version, exact target, performed/not-performed status, timestamp, and limitations. Test Arabic RTL, English LTR, PDF export, and report isolation.

## Current truth (must remain visible until gates pass)
- Malware / antivirus: NOT SCANNED.
- AI / deepfake / manipulation: NOT VERIFIED / NOT ANALYZED.
- Device/account intrusion: NOT CHECKED.
- SafeLink / QR: local URL/payload indicators only; no external reputation or antivirus.
- SHA-256: exact-file evidence fingerprint only; not a safety verdict.

## Decision
Proceed with a local-only ClamAV Android build feasibility spike first. Do not integrate or advertise ClamAV, YARA-X, C2PA, or an AI detector as operational until the acceptance gates above are met.

## Phase 0 findings — 2027-01-01
The official ClamAV platform documentation lists supported/tested Linux ARM64 distributions, macOS, and Windows, but does not list Android. It recommends 3 GiB+ RAM for standard signature-database use and 5 GiB free disk space for the ClamAV application. These are upstream recommendations, not measured VIRIFIXO requirements:
- https://docs.clamav.net/Introduction.html
- https://github.com/Cisco-Talos/clamav/issues/1179

In issue #1179, an upstream maintainer explicitly stated that Android / Termux X11 is not supported or tested by the ClamAV team. This is a significant support and reliability risk, even though community packaging and ports exist.

The upstream libclamav build has a substantial native dependency chain (bzip2, zlib, libxml2, PCRE2, OpenSSL, json-c, pthreads, and others). A Linux ARM64 cross-build recipe is not an Android NDK build recipe:
- https://github.com/Cisco-Talos/clamav/blob/main/INSTALL.md
- https://github.com/Cisco-Talos/clamav/blob/main/INSTALL-cross-linux-arm64.md

A community Android project (ClamGuard) advertises an arm64-v8a ClamAV-based APK, but it is not an upstream-supported integration and its release claims are not independent validation. It may be inspected as a research reference only; do not copy binaries or code into VIRIFIXO without a full source, provenance, license, security, and reproducible-build review:
- https://github.com/KEYTRON/ClamGuard

### Revised decision
**Do not yet commit to bundling ClamAV in VIRIFIXO.** The first phase is now a bounded feasibility comparison:
A. Reproducibly build and run an Android arm64 ClamAV prototype (not just Linux ARM64) with a signed/current database and EICAR test.
B. Independently inspect the ClamGuard build approach as a research reference, without importing its artifacts.
C. Compare install size, database size/update strategy, peak RAM, CPU/time per MB, archive limits, cold-start, offline operation, and license obligations on a physical Android 16 device.
D. If the Android native port cannot pass these gates within reasonable resource limits, stop the ClamAV path rather than ship a slow or unsupported scanner; evaluate another genuinely on-device engine with a clear license and test corpus.

### Privacy-safe test protocol
- Use the standard EICAR anti-malware test file only (not live malware), plus a benign test corpus.
- Generate test files locally; do not upload user media.
- Confirm positive detection of EICAR and no false positive on the benign corpus.
- Test corrupted/oversized archives, encrypted archives, unsupported formats, interrupted scans, stale/missing database, and signature update failure.
- Record exact engine build, signature database version, file SHA-256, scan completion state, and timestamp.
- A no-detection result must be described as "No known signature detected by [engine/version]" and never as a guarantee that the file is safe or virus-free.
- Do not request broad storage access. Scan only user-selected files granted through Android's Storage Access Framework.

### Scope boundary
A file scanner does not inspect the whole Android device, other apps' private data, account sessions, or network activity. It must not be presented as a hacker-detection or real-time device-protection product.

### Community Android prototype inspection
A source-level review of KEYTRON/ClamGuard (README, build script, scanner, runtime asset manager, and shell helper) found:
- Its scan path starts the scanner through `su -c` (root shell). It is therefore not evidence of a working non-root scanner for a standard consumer phone.
- The repository includes prebuilt ARM64 native shared libraries; the reviewed build script packages those binaries but does not reproduce their native ClamAV build from source.
- Its runtime downloads/updates signature databases from the network. This is not inherently prohibited, but it requires a carefully designed privacy/update policy and must be disclosed; no user media should be uploaded.
- It is GPL-2.0. Any reuse or distribution requires a formal license and source-compliance review.
- The README's broad scanning claims are not independent proof of correctness, detection coverage, false-positive rate, or operation on VIRIFIXO's target device.

Sources inspected:
- https://github.com/KEYTRON/ClamGuard
- https://raw.githubusercontent.com/KEYTRON/ClamGuard/main/src/com/keytron46/clamguard/ClamScanner.java
- https://raw.githubusercontent.com/KEYTRON/ClamGuard/main/src/com/keytron46/clamguard/ShellUtils.java
- https://raw.githubusercontent.com/KEYTRON/ClamGuard/main/build-tools/build-apk.sh
- https://github.com/KEYTRON/ClamGuard/blob/main/LICENSE

**Result:** ClamGuard is not an acceptable drop-in component for VIRIFIXO on a non-root Samsung Galaxy A16. Keep it as a research reference only; do not copy its binaries, invoke root, or make its scan claims.
