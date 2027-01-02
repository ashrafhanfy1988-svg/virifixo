# VIRIFIXO report acceptance contract — candidate 1.2.3 / 2 January 2027

This contract defines the report behavior expected from the isolated candidate branch `feat/youtube-description-link-evidence-2027-01-02`. It is not a statement that the production release is updated or that every specialist security engine is complete.

## First-view categories

The report should show only categories relevant to the selected input, with a clear first result and next action:

1. Safety — NOT VERIFIED unless an appropriate safety scan actually ran.
2. Malware — NOT SCANNED unless an antivirus engine actually ran.
3. AI-generated / AI-manipulated — show the exact Detectra screening signal when it ran; otherwise NOT ANALYZED.
4. Audio — NOT ANALYZED unless a dedicated audio check actually ran.
5. Visual content / authenticity — NOT VERIFIED unless forensic analysis actually ran.
6. Link / phishing — local URL-text indicators only unless a real destination scan ran.
7. Hacker / account or device intrusion — NOT CHECKED; do not infer a hacker identity.
8. Source / publisher — public platform metadata or embedded provenance only; do not imply verified real-world identity.

An unperformed or unsupported check must never be converted into “safe”, “original”, “authentic”, or “verified”.

## Local image behavior

- JPEG/PNG: local preview, supported metadata/EXIF, SHA-256, embedded C2PA manifest parsing, and optional Detectra v3 image screening.
- Detectra is an AI-source screening model, not a general manipulation-localization or forensic authenticity engine.
- The first-use model download (approximately 43.7 MB plus runtime) requires explicit user confirmation.
- The pinned model hash is verified before inference. Image score bands are screening signals only: >=0.65 AI-likely model signal; <=0.35 low-signal; the middle band is inconclusive.
- A high score is not proof of AI generation; a low score is not proof of human origin or authenticity.
- C2PA parsing is limited to embedded JPEG/PNG manifests. Remote manifest retrieval and trust lookups are disabled. A missing manifest is not proof of originality.

## Local video behavior

- Video remains local and is previewed in the browser/WebView.
- Optional Detectra screening applies the image model to up to eight evenly sampled frames.
- The report may include frame count, mean/per-frame scores, model identity and limitations; no frame thumbnails are generated or displayed.
- This is experimental frame-level evidence only. The image thresholds are not validated for video. It is not a dedicated face-swap/deepfake detector and does not analyze audio.
- Malware scan, full video authenticity and AI-audio analysis remain NOT PERFORMED / NOT VERIFIED.

## YouTube, SafeLink and QR

- YouTube uses server-side Data API v3 public metadata. The API key stays server-side; metadata does not prove safety, authorship or authenticity.
- The website and Android result panels suppress non-decision metadata such as raw IDs, engagement counters, duration and full descriptions.
- Up to 20 distinct HTTP(S) URLs in a public YouTube description may be passed to the existing local SafeLink URL-text analyzer. URLs are not fetched, followed, DNS-resolved, reputation-checked or uploaded. Full paths and query tokens are omitted from user-facing evidence.
- Android SafeLink and QR Shield use local URL/payload indicators. They do not perform DNS, redirect, page-content, external reputation or antivirus scans, and they do not automatically open destinations.

## Report isolation, export and privacy

- New Check clears prior report state. Image, video, YouTube, SafeLink and QR results remain separate.
- First-view summary stays concise; detailed evidence may contain file properties and SHA-256.
- SHA-256 identifies exact file bytes only; it does not prove safety, authorship or authenticity.
- Selected image/video bytes remain on-device for C2PA and Detectra processing. Public model/runtime assets may be downloaded; media bytes are not uploaded for those checks.
- PDF print/save behavior must be tested on the physical Android device before it is certified.

## Automated validation evidence

- GitHub Actions run: [53287731125](https://github.com/ashrafhanfy1988-svg/virifixo/actions/runs/53287731125) — complete job passed.
- 118 Node regression tests passed, 0 failed; separate JPEG EXIF sub-IFD parser test passed.
- Detectra pinned model SHA-256 verified and ONNX Runtime Web/WASM smoke inference passed on a dummy tensor. This proves runtime compatibility, not accuracy on real media.
- C2PA runtime bundle, QR decoder bundle, dependency audit, Android native generation and debug APK build passed.
- Candidate package: `com.virifixo.mobile.safetytest`; version `1.2.3`, versionCode `6`.
- APK size: `4,926,701` bytes. APK SHA-256: `896bca16d6764fe6e4c6d7ae4c22d3f7702bb7a91daff9b7511c33b158eba984`.
- APK signer certificate SHA-256 matched the configured persistent signing certificate: `01efc3a7426f361c7c1e880d26beb98e22e77f627e4e7c05b792c0834c5823d1`.
- Internal debug artifact: [virifixo-android-debug](https://github.com/ashrafhanfy1988-svg/virifixo/actions/runs/53287731125).

## Physical-device acceptance still required

The above is CI evidence, not physical-device acceptance. Candidate 1.2.3 must still be installed as an update on the Samsung Galaxy A16 and tested for first-use model consent/download/cache, local image/video inference, C2PA outcomes, report wording/isolation, Arabic/English layout, Share intake, SafeLink/QR, and PDF save/reopen. Earlier 1.2.0 device tests do not certify candidate 1.2.3.

## Change control

PR #155 remains a draft and is not merged. No merge to `main`, production deployment, YouTube API/Google Cloud change, external media upload, paid service, company outreach or external distribution of project materials is authorized by this contract.
