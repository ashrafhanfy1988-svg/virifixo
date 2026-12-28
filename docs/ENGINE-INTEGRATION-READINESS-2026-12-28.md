# VIRIFIXO — Real Engine Integration Readiness
Date: 2026-12-28
Status: research and architecture decision only; no provider connected and no media upload enabled.

## Current verified implementation boundary

The Android unified registry currently adapts:
- SafeLink: local URL-text indicators only; it does not resolve DNS, query reputation services, fetch pages, or scan downloads.
- QR Shield: local decoded-payload indicators only; it does not open destinations or query external reputation.
- Document photo review: file type/size, decoded dimensions, and selected EXIF observations; official compliance remains unverified without a current sourced profile.

The registry intentionally returns `NOT_TESTED` for:
- AI-generated / AI-manipulated media detection.
- Antivirus / malware scanning.
- C2PA provenance validation.

The current Node server exposes the YouTube metadata route only. The mobile app CSP currently allows its VIRIFIXO API origin, not arbitrary detection vendors. No file-upload route or external detector credential is present. These boundaries must remain true until a separate, reviewed implementation is accepted.

## Decision summary

| Capability | Candidate | Execution location | User-media transfer | Decision |
|---|---|---|---|---|
| Malware scan | ClamAV (`clamd`) | Dedicated private scanning service | Would require an explicit upload from device to VIRIFIXO-controlled service | Preferred self-hosted first candidate; do not deploy until storage, isolation, capacity and operating cost are approved |
| AI-generated / deepfake media | Reality Defender RealAPI or Hive Detection API | Vendor cloud | Vendor receives the submitted media | Evaluate with synthetic fixtures and written privacy/retention terms before any integration |
| C2PA provenance | Official CAI `@contentauth/c2pa-web` SDK | Browser/WebView WASM | Can read the selected local Blob without uploading the media | Preferred privacy-preserving prototype; validate package size, supported formats, trust settings and Android WebView performance first |
| URL reputation | Commercial URL reputation provider under a suitable license | Server-side | Send URL/host indicator, not the media file | Separate follow-up; never treat local SafeLink heuristics as reputation scanning |

## Malware scanning: ClamAV

ClamAV documents `clamd` as a multi-threaded scanning daemon using `libclamav` and signature databases refreshed with `freshclam`. Its TCP socket does not authenticate clients; the official documentation explicitly warns not to expose it to the Internet.

Required architecture if approved:
1. Keep the scanner on a private network, reachable only by the VIRIFIXO API service.
2. Stream the submitted file to the scanner; do not persist it to disk or object storage by default.
3. Enforce file-size, type, timeout, concurrency and decompression limits before scanning.
4. Record scanner version, signature database timestamp, file SHA-256, scan time and exact engine verdict.
5. Return distinct states: `MALICIOUS_DETECTED`, `NO_DETECTION`, `UNSUPPORTED`, `LIMIT_EXCEEDED`, `SCAN_ERROR`, and `NOT_TESTED`.
6. Describe `NO_DETECTION` as “No malware detected by this scanner”; never say “virus-free” or “guaranteed safe”.

This requires an explicit in-app disclosure and user action before a local file leaves the device. It is not an on-device antivirus engine and must not be described as protecting the whole phone.

Official references:
- https://docs.clamav.net/manual/Usage/Scanning.html
- https://docs.clamav.net/manual/Usage/ClamdProtocol.html

## AI media detection: vendor evaluation

### Reality Defender RealAPI
The public product page states:
- Free tier: 50 image scans/month, image analysis only.
- Business tier: 1,000 scans/month, image/audio/video analysis; page displays $399 with annual billing selected.
- Enterprise: custom pricing.
- Results include Authentic, Suspicious or Manipulated with supporting detail.
- Media is submitted to the vendor API for analysis.

This is a clear trial path for image detection, but the pricing unit and commercial terms should be confirmed directly before budgeting. The free image-only tier does not validate video detection.

Reference: https://www.realitydefender.com/product/realapi

### Hive AI-Generated Image and Video Detection
The official API documentation describes:
- AI-generation classification and source-model classification.
- Separate deepfake face detection.
- Image and video format support.
- Confidence scores and recommended thresholds; the vendor recommends starting thresholds of 0.9 for AI-generated images/video and deepfake images, and video deepfake signals based on consecutive frames or a share of frames.
- C2PA-related metadata may also be returned when present, but vendor documentation warns that metadata may be stripped or falsified and should be interpreted holistically.

This offers broader image/video coverage, but price, retention, training-use, regional processing and deletion commitments need written confirmation before any user media is sent.

References:
- https://docs.thehive.ai/docs/ai-image-and-video-detection
- https://docs.thehive.ai/reference/ai-generated-image-and-video-detection-1

### Integration safeguards for either provider
- Never send a file automatically when the user selects it.
- Show the provider name, purpose, file types, data transfer and privacy terms before a separate “Send for AI analysis” consent action.
- Do not send identity documents, private images or confidential media by default.
- Do not store vendor credentials in the app or browser; keep them server-side.
- Preserve provider raw confidence/model output in technical evidence, but show a calibrated result and a clear inconclusive state to users.
- Do not infer “authentic” merely because no AI signal was detected.
- Add a provider timeout, unsupported-media and service-unavailable state; failure must remain “not verified”, not “not AI”.

## C2PA: local-first provenance

The official CAI JavaScript SDK provides `@contentauth/c2pa-web` for browser-side reading and validation of C2PA manifests from a local Blob. This can avoid uploading the original file. The SDK uses WebAssembly and a worker; the app must package and load both assets locally, and its trust configuration must be reviewed.

Implementation must distinguish:
- `NO_MANIFEST_FOUND`: no Content Credentials manifest was found. This does not imply AI generation or manipulation.
- `MANIFEST_PRESENT_VALID`: manifest validation succeeded under the configured trust policy.
- `MANIFEST_PRESENT_UNTRUSTED`: manifest exists but signer trust was not established.
- `MANIFEST_INVALID`: cryptographic or structural validation failed.
- `UNSUPPORTED`, `ERROR`, `NOT_TESTED`.

Do not equate a valid C2PA manifest with proof that the depicted scene is true; it is provenance evidence about a signed asset and its declared history. Test signature trust, revocation behavior, missing network, stripped metadata, unsupported formats, and performance on Android WebView before promoting the result.

References:
- https://opensource.contentauthenticity.org/docs/c2pa-js/
- https://opensource.contentauthenticity.org/docs/tasks/read/
- https://github.com/contentauth/c2pa-js

## Explicit exclusion: VirusTotal Public API

Do not integrate the free Public API into VIRIFIXO. VirusTotal's official documentation says the Public API must not be used in commercial products or services. Its upload documentation also says submitted files and queried indicators are added to the VirusTotal dataset and made accessible to the community. A paid/private commercial agreement would need separate evaluation and user consent; the public key is not a shortcut.

References:
- https://docs.virustotal.com/reference/public-vs-premium-api
- https://docs.virustotal.com/reference/files-scan
- https://docs.virustotal.com/docs/how-it-works

## Recommended implementation order

1. Prototype local C2PA reading on synthetic/public test fixtures only; package the WASM and worker locally and measure APK size and WebView latency.
2. Evaluate Reality Defender image-only trial and Hive image/video coverage using synthetic fixtures only. Obtain written data-retention, training-use, deletion, region and commercial-use terms before any production media submission.
3. Design a separate private ClamAV scanning service and its operational budget. Do not expose `clamd` TCP publicly and do not enable file upload without a clear user-consent flow.
4. Add provider-specific adapters to the unified registry only after each engine passes fixtures, failure-mode tests, privacy review and owner approval.
5. Keep unsupported checks `NOT_TESTED` until an actual result from a live, validated engine is attached to that report.

## Acceptance gates

- No new upload or third-party request occurs on file selection or preview.
- Consent is explicit, per scan, and revocable before transfer.
- API keys remain server-side.
- The report identifies the exact engine/provider, model or signature version when available, timestamp, file hash scope, result, confidence and limitations.
- Clean/no-detection and inconclusive/error are separate states.
- Tests include benign synthetic fixtures, known test detections where safely available, malformed inputs, timeouts, oversized files, offline mode and provider outages.
- No claim of malware-free, authentic, original or safe viewing is made from incomplete or heuristic checks.
- No production deployment, API-key change, Cloudflare/Render service change, purchase, account registration or external outreach is included in this research PR.
