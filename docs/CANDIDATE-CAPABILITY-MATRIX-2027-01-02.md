# VIRIFIXO Candidate Capability Matrix — 2027-01-02

This document describes the isolated candidate branch `feat/youtube-description-link-evidence-2027-01-02`. It is not a statement that the production release is updated or that all requested engines are complete.

## Implemented in this candidate

| Area | Candidate capability | Evidence and limits |
|---|---|---|
| Local file identity | SHA-256 of the selected local file | Hash is calculated locally. It identifies the exact bytes; it does not establish safety or authenticity. |
| Image metadata | JPEG/PNG metadata and supported EXIF inspection | Embedded metadata is untrusted and does not prove capture date, location, or authorship. |
| C2PA provenance | Reads embedded C2PA manifests from supported JPEG/PNG files using `@contentauth/c2pa-web` 0.17.5 | Remote manifest retrieval and trust lookups are disabled. `VALID` means the SDK validated the embedded record; it does not mean the signer is trusted. Invalid/unverified AI-origin declarations are labeled unverified. No C2PA support for video/audio in this candidate. |
| AI-generated image screening | Detectra v3 ONNX model, local WASM inference | Model source: `TensorFold/detectra-v1`; pinned revision `d8709d3c39aa69ab862748badce0d4a06e90bf4c`; SHA-256 `1414b9aafaa01a644ed706224973f09b53a1388282104409862df9893b1b962b`; approximately 43.7 MB. User must approve first-use download. The model hash is checked before inference. Scores >=0.65 are an AI-likely model signal, <=0.35 are low-signal, and the middle band is inconclusive. These are screening signals, not proof of AI generation, human origin, or authenticity. |
| Video-frame AI screening | Applies the same Detectra image classifier to eight evenly sampled frames from a local video | Frame-level mean and individual scores are reported. The image thresholds are not validated for video. This is not a dedicated face-swap/deepfake detector, does not analyze audio, and does not establish full video authenticity. No frame thumbnails are added to the report. |
| YouTube source review | Reads public YouTube metadata through the existing server-side integration | Public metadata does not establish safety, authorship, or content authenticity. No YouTube API key is exposed in the browser. |
| YouTube description URLs | Extracts up to 20 distinct HTTP(S) URLs from the public description and applies the existing local SafeLink URL-text heuristics | URLs are not fetched, followed, DNS-resolved, reputation-checked, or uploaded. Only host and local indicators are added to the report; full paths/query tokens are omitted. |
| SafeLink and QR | Android candidate: local URL/QR parsing and heuristic indicators. Website candidate: local URL-text analysis for YouTube description links. | Not a full phishing reputation service, redirect analysis, DNS check, page-content scan, or antivirus scan. A clean heuristic result is not proof that a destination is safe. |
| Report isolation | New Check/report clearing and media-specific report state | Image, video, YouTube, SafeLink, and QR report data are kept separate in the candidate. |
| Privacy | Selected media stays on-device | Public model/runtime assets may be downloaded. The media itself is not uploaded for C2PA, Detectra, or video-frame analysis. |

## Not implemented or not validated

| Requested capability | Status |
|---|---|
| Full antivirus / malware scanning of local files | **Not implemented.** No ClamAV or equivalent antivirus engine scans the selected media in this candidate. |
| Known-malware hash reputation | **Not implemented.** No authenticated MalwareBazaar/abuse.ch feed is configured. |
| Live phishing/domain reputation, DNS, redirects, destination page inspection | **Not implemented.** The current URL checks are local text heuristics only. |
| Dedicated video face-swap/deepfake model | **Not implemented.** Detectra is an image model applied to sampled video frames only. |
| Dedicated AI-audio / voice-cloning detection | **Not implemented.** Video audio tracks are not analyzed; standalone audio-file analysis is not available in this candidate. |
| Device/account compromise detection | **Not implemented.** The app does not inspect device processes, account sessions, or network state and cannot identify a hacker from a media URL. |
| Independent publisher identity verification | **Not implemented.** Public platform metadata and embedded provenance are evidence sources, not proof of real-world identity. |
| C2PA video/audio parsing | **Not implemented.** Current embedded-manifest parsing supports JPEG/PNG only. |
| Play Store / release-signed Android package | **Not prepared.** The APK produced here is an internal debug build. |

## Validation evidence

- GitHub Actions run: [53286703883](https://github.com/ashrafhanfy1988-svg/virifixo/actions/runs/53286703883).
- CI passed JavaScript syntax checks, API integration checks, URL parser regressions, JPEG EXIF tests, report tests, C2PA tests, Detectra preprocessing/score-band tests, local video-frame sampling/aggregation tests, and dependency audit.
- CI downloaded the pinned Detectra model, verified the expected SHA-256, and completed a real ONNX Runtime Web/WASM inference smoke test using a dummy tensor. This confirms model/runtime compatibility; it does **not** validate classification accuracy on real photographs or videos.
- APK package: `com.virifixo.mobile.safetytest`, versionCode `6`, versionName `1.2.3`.
- APK size: `4,926,729` bytes (below the 8 MB compact-build budget).
- APK SHA-256: `c5124156bd2adc3a14b1c314d9d535441d8d7c3012ce6939026815baca23dfb8`.
- APK signer matches the repository's configured persistent debug signing certificate. This remains a debug APK, not a release-signed Play Store package.
- Internal artifact: [virifixo-android-debug.zip](https://github.com/ashrafhanfy1988-svg/virifixo/actions/runs/53286703883/artifacts/18461067161).
- Isolated static preview: https://virifixo-evidence-preview-20270102.onrender.com. The page content was fetched and checked; interactive browser analysis with real media and on-device Galaxy A16 acceptance remain pending.
- No merge to `main`, production deployment, YouTube API/Google Cloud configuration change, or external company communication was performed.

## Acceptance still required

1. Test the candidate APK on a real Android device with at least one ordinary photograph, one AI-generated image, and one local video. Confirm the first-use model download prompt, progress, result, and report/PDF behavior.
2. Test the website candidate with the same image/video cases in a real browser.
3. Validate false-positive/false-negative behavior against a documented, rights-cleared test set before using Detectra results for user-facing high-confidence decisions.
4. Complete dedicated antivirus, phishing reputation, face-deepfake, and audio models only when a privacy-preserving, commercially usable, and operationally suitable engine is available.

**Product rule:** A check is reported as performed only when its engine actually ran. Absence of a finding is never presented as proof of safety, originality, or authenticity.
