# VIRIFIXO Known Limitations — Candidate 6.0

This document lists limitations that must remain visible to users and reviewers until a dedicated, validated engine is integrated.

## Security scanning

1. **No full antivirus scan:** the candidate does not include ClamAV or another antivirus engine scanning file contents. SHA-256 is calculated for evidence identity only.
2. **No known-malware hash reputation:** local hashes are not checked against an authenticated malware sample feed.
3. **No live URL reputation:** SafeLink currently checks URL text and local indicators. It does not perform DNS resolution, redirect following, TLS certificate validation, destination page inspection, or reputation lookups.
4. **No account/device intrusion inspection:** VIRIFIXO does not inspect operating-system processes, browser sessions, account login history, or network traffic. It cannot identify a hacker from a media URL.
5. **No security guarantee:** a result with no obvious indicators does not prove that a file or destination is safe.

## AI and authenticity

1. **Detectra is a screening model:** a high score is not proof that an image is AI-generated; a low score is not proof that it is human-created or authentic.
2. **Model-domain limits:** Detectra v3 is used as a still-image classifier. It is not a general forensic detector for every editing method, camera pipeline, or image format.
3. **Video is frame-level only:** eight frames are sampled and passed through the image model. The model's thresholds are not validated for video. It is not a dedicated face-swap/deepfake detector and can miss manipulation between sampled frames.
4. **Audio is not analyzed:** the audio track of a video is not processed. No dedicated AI-speech, voice-cloning, or audio-editing detector is included.
5. **No proof of truth:** even a human-origin image/video can be staged, misleading, or presented out of context.

## C2PA and source

1. C2PA parsing is limited to embedded JPEG/PNG manifests in this candidate.
2. A valid C2PA integrity result does not establish that the signer is a trusted real-world identity.
3. An absent C2PA manifest does not prove that content is original.
4. Public YouTube channel/video metadata does not independently establish ownership, authorship, or truth.
5. A C2PA AI-origin assertion is treated as verified provenance evidence only when the manifest validation state is valid/trusted; otherwise it is explicitly labeled unverified.

## Platform and validation

1. The Detectra model and runtime require network access on first use. The model is approximately 43.7 MB and is downloaded only after explicit user approval.
2. Browser/WebView storage may be cleared, requiring a future model download.
3. The CI model smoke test validates SHA-256 and ONNX runtime inference on a dummy tensor. It does not validate classification accuracy on a rights-cleared real-world test set.
4. The candidate has not yet completed manual Galaxy A16 acceptance for the new Detectra image/video flows.
5. The static website preview has been deployed and its page content checked, but real-media interactive browser acceptance and print/PDF acceptance remain outstanding.
6. The Android package is an internal debug APK. It is not a Play Store release package.

## Required before any completion claim

- Rights-cleared real/fake image and video test set with documented false-positive and false-negative results.
- Manual Android and website acceptance of model download, progress, inference, report isolation, and print/PDF.
- A commercially usable and privacy-preserving antivirus engine.
- A privacy-preserving URL reputation/redirect intelligence source.
- Dedicated video face-deepfake and multilingual audio detection engines, with Arabic audio support validated before any Arabic result is presented.
