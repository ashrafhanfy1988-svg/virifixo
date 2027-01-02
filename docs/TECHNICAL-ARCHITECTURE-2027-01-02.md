# VIRIFIXO Technical Architecture — Candidate 6.0

## 1. Product role

VIRIFIXO is an independent evidence layer for reviewing public media sources and local media files. It is not a replacement for platform moderation, antivirus products, forensic laboratories, or specialist deepfake detection systems.

The report follows the principle **Evidence, not assumptions**: each status is tied to a check that actually ran, with supporting evidence and limitations.

## 2. Main components

### Website
- Static bilingual interface served from the `public/` directory.
- Client-side image/video file selection and local processing.
- Unified report renderer separates Safety, AI/Deepfake, Audio, Visual Content, Source/Publisher, Link/QR, Malware, and Intrusion categories.
- Browser print/PDF uses the browser print workflow; print layout is separate from the on-screen report.
- YouTube public metadata is requested through the existing VIRIFIXO server integration. No YouTube API key is exposed in client-side code.

### Android
- Capacitor-based Android application using the same `mobile/www/` client assets and report logic.
- Native share intent and Android print/PDF bridge remain separate from the web implementation.
- Candidate package: `com.virifixo.mobile.safetytest`.
- Model/runtime assets are not bundled in the APK; they are downloaded on demand after the user approves the Detectra model download.

### YouTube evidence
- Existing server-side YouTube Data API integration retrieves public metadata.
- Website and Android client reports filter non-decision metadata and do not present channel/video IDs, view/like/comment counts, duration, or the full description as verification evidence.
- Distinct HTTP(S) URLs in the public description are extracted locally (maximum 20) and passed to the existing SafeLink URL-text analyzer.
- Discovered URLs are not fetched, followed, DNS-resolved, or sent to a reputation service.

### C2PA provenance
- Uses `@contentauth/c2pa-web` version `0.17.5`.
- Reads embedded manifests from supported JPEG/PNG files.
- Remote manifest fetching and trust lookups are disabled.
- Report distinguishes invalid/incomplete records, valid integrity with untrusted signer, and trusted signer only if the SDK explicitly returns that state.
- An AI-origin assertion in an invalid/unverified manifest is not presented as verified evidence.

### Detectra inference
- Model: `TensorFold/detectra-v1`, revision `d8709d3c39aa69ab862748badce0d4a06e90bf4c`.
- Model SHA-256: `1414b9aafaa01a644ed706224973f09b53a1388282104409862df9893b1b962b`.
- Model size: approximately 43.7 MB.
- Runtime: ONNX Runtime Web `1.24.3`, WASM execution provider.
- Model is fetched from its pinned public repository revision only after first-use approval. The exact bytes are SHA-256 verified before inference.
- Image preprocessing is local: create an image bitmap, resize the shortest edge to 440 px, center crop to 384×384, convert to RGB float32 NCHW, and apply ImageNet normalization.
- The selected image is not uploaded. The model is cached locally where browser storage permits.
- Image score bands: >=0.65 AI-likely model signal; <=0.35 low-signal; between those values inconclusive. A low score is not proof of human origin.

### Video frame screening
- Uses the same Detectra image model; no separate video model is claimed.
- The local video is decoded in a browser video element. Eight evenly spaced frames are sampled, resized locally, converted to temporary JPEG blobs, and screened sequentially.
- The report contains frame count, mean score, per-frame scores, frames at/above the image-model threshold, model identity, and model hash verification.
- No frame thumbnails are added to the verification report.
- This is an exploratory frame-level signal only. The image thresholds are not validated for video; it is not a dedicated face-swap/deepfake detector and does not analyze audio.

## 3. Report state and isolation

- Starting a new check clears previous report state.
- Media reports keep independent image, video, C2PA, Detectra, SafeLink, and QR state.
- A new image report cannot inherit an old YouTube/video result.
- Report categories show NOT PERFORMED / NOT VERIFIED when the corresponding engine did not run.
- A clean URL heuristic or a low Detectra score is never translated into a general SAFE verdict.

## 4. Privacy boundaries

- Local image and video bytes remain in the browser/WebView.
- C2PA parsing and Detectra inference are performed locally.
- Public model and runtime assets may be downloaded from public repositories/CDNs; the Detectra model download requires explicit first-use approval.
- No selected media file is uploaded for AI inference or provenance parsing.
- YouTube public metadata remains a server-side API operation.
- Account/device intrusion checks, antivirus scanning, and live domain reputation lookups are not represented as performed.

## 5. Deployment boundaries

- This candidate is developed on `feat/youtube-description-link-evidence-2027-01-02`.
- Website preview: https://virifixo-evidence-preview-20270102.onrender.com
- No merge to `main`, production deployment, YouTube API/Google Cloud configuration change, or external company communication is part of this candidate work.
- The Android package produced by CI is an internal debug APK, not a release-signed Play Store package.
