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
