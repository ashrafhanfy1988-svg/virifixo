# VIRIFIXO Technical Readiness Dossier — 2 January 2027

**Status:** Internal engineering dossier — not an external representation or launch approval.

## 1. Product boundary
VIRIFIXO is an independent evidence layer that reports which checks were actually performed, the evidence returned, the scope/coverage, the source and timestamp, and the limitations. It is not represented as a replacement for dedicated deepfake, antivirus, or platform-native trust systems.

## 2. Verified implementation evidence

| Area | Verified evidence | Current boundary |
|---|---|---|
| Android 1.2.3 candidate | CI run 53269905938 succeeded; 110 mobile tests passed, 9 C2PA adapter tests passed; package identity/version/signature checked; APK 8,649,569 bytes. | CI build only. No physical-device acceptance for this candidate. |
| SafeLink / QR evidence contract | Local analyzers are wrapped with structured check IDs, status, engine/version, timestamp, input scope, coverage, evidence, privacy mode and limitations. URL/QR report arrays include those fields. | URL text heuristics and QR payload analysis are not full URL reputation, malware scanning or device-compromise analysis. |
| URL privacy | No user URL is sent to PhishTank or another external reputation provider by the current branch. Regression tests cover query-token redaction and local-only mode. | No live external reputation feed is currently integrated. |
| AI image model candidate | RAIW package 0.13.2 and its 61.3 MB model bundle loaded on a free CPU runner. The documented weight SHA-256 was verified. Two public fixtures were processed. | Candidate smoke test only; not yet integrated into Android or web product. |
| Local CV compatibility | A NumPy/Pillow compatibility layer was compared against desktop OpenCV for the exact operations used by the RAIW feature pipeline. The parity test passed on run 53271443683. | The Android Chaquopy/ONNX Runtime POC build and emulator runtime test are still pending. |

## 3. AI image candidate evidence
- Upstream project: `wiltodelta/raiw-source-classify`, Apache-2.0.
- Package: `raiw-source-classify==0.13.2`.
- Weight bundle: `multi-provider-source-v12.npz`; SHA-256: `ea7cae972b4bd300653692a9a2ace5a88e6bd896a473c2424bf70cfdf2d53a77`.
- Public ChatGPT-generated fixture: model returned `synthetic_detected=true`, provider label `openai`, probability about 0.9938.
- Public real-photo parrot fixture: model returned `synthetic_detected=false`, provider attribution abstained, probability about 0.0270.
- The model describes a likely AI generation/export pixel pipeline. It does not verify authorship, C2PA, SynthID, or invisible watermarks. A negative/unknown result is not proof of authenticity.
- These two fixtures are a smoke test, not an independent accuracy study or a basis for user-facing claims.

## 4. Separate provenance and manipulation claims
- C2PA is a provenance/manifest integrity check, not an AI-image detector and not proof that depicted events are true.
- The RAIW candidate is an AI source-pipeline classifier, not a general image manipulation detector.
- A separate manipulation-localization engine still needs evaluation and validation.
- SHA-256 fingerprints file bytes; it does not establish safety or authenticity.

## 5. URL / phishing evidence strategy
- Current SafeLink is local URL-text heuristic analysis; QR Shield decodes payloads locally and does not automatically open them.
- Do not send user-submitted URLs to a reputation provider without explicit consent.
- Research candidate: download PhishTank's verified-online database as a public threat feed, then perform matching locally on-device. This transmits no user URL, but requires a transparent database-update action, terms review, feed-size/CORS validation and attribution.
- No PhishTank feed has yet been downloaded or integrated.

## 6. Antivirus / malware
- No validated antivirus engine is currently integrated into the Android or web product.
- ClamAV Android/Bionic build work is not sufficient evidence: it has not passed app-sandbox runtime, signature initialization, EICAR and benign-corpus tests. The Termux-linked build is not suitable for direct bundling.
- Any future engine must be tested against EICAR and benign files, include signature database provenance/update time, and report only what it scanned.
- A hash match can identify a known sample; no match cannot be presented as “safe”.

## 7. Video and audio
- No validated general-purpose video or AI-voice detector is currently integrated.
- Frame sampling with an image model, if later implemented, must be reported as sampled-frame evidence with exact coverage; it is not equivalent to a video-level deepfake verdict.
- Audio checks must be independent from video/image checks and must state the sample duration and signal scope.

## 8. Website and physical device
- Website integration of the new engine registry and AI model remains pending.
- The 1.2.3 registry candidate has passed CI but has not been installed and accepted on a physical Samsung device after these code changes.
- The Chaquopy/ONNX Runtime Android proof-of-concept is isolated on `engineering/android-raiw-chaquopy-poc-2027-01-02`; it is not merged, not deployed, and not a release candidate.

## 9. External presentation readiness
**Not ready for external delivery yet.** The current evidence supports a credible architecture and verified local SafeLink/QR reporting, plus an early AI-image model candidate. It does not support claims that image/video/audio/URL/virus checks are all operational.

Before external delivery, complete:
1. AI image model runtime proof on Android and browser-local website, including representative benchmark and false-positive testing.
2. A separate manipulation detector evaluation.
3. Audio/video engine evaluation and real runtime tests.
4. A malware engine and signature-update proof with EICAR/benign tests.
5. Website and physical-device acceptance for the exact candidate build.
6. Refresh the English presentation from the verified test evidence and explicitly label experimental/unavailable capabilities.

## 10. Change and release controls
All work remains on isolated engineering branches. No merge to `main`, production deployment, YouTube API/Google Cloud change, external media upload, paid service, company outreach, or file delivery to a company is authorized by this dossier.
