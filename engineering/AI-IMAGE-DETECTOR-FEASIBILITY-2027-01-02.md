# VIRIFIXO — local AI image detector feasibility (2027-01-02)

## Decision boundary

C2PA provenance validation and AI-generated-image detection are separate checks. A missing C2PA manifest is not evidence of AI generation; a valid C2PA manifest is not proof that a depicted scene is true and does not guarantee that AI was not used.

No AI detector is enabled in VIRIFIXO by this note. Current report status must remain `AI-generation / manipulation analysis: NOT TESTED` until a pinned model passes independent evaluation and physical-device testing.

## Candidate comparison

### Candidate A — Detectra v3 (preferred for evaluation, not yet approved for product use)

- Model: ViT-S/16, 384×384 input, fp16 ONNX.
- Weights size: 43.7 MB.
- Model card license: MIT; base Community Forensics ViT-S is also described as MIT.
- Runtime: ONNX Runtime Web, WebGPU with WASM fallback.
- Reported model SHA-256: `1414b9aafaa01a644ed706224973f09b53a1388282104409862df9893b1b962b`.
- Immutable model revision to pin: `d8709d3c39aa69ab862748badce0d4a06e90bf4c`.
- The project describes a one-time model download followed by local/offline inference. VIRIFIXO would download only model weights; selected user media must remain local and must never be uploaded.
- Published results are author-reported: 97.0% balanced accuracy on a held-out WildRF test set, 96.9% after resizing/JPEG mangling, and 99.4% on a modern-generator evaluation split. These numbers are not VIRIFIXO validation and must not be copied into product claims.

References:
- Model card: https://huggingface.co/TensorFold/detectra-v1
- Pinned model file: https://huggingface.co/TensorFold/detectra-v1/resolve/d8709d3c39aa69ab862748badce0d4a06e90bf4c/model.onnx
- Source and browser inference pipeline: https://github.com/ashhart/Detectra

### Candidate B — Deckard618/imdet pe_tiny (small baseline)

- ONNX weights: 12.5 MB; 6M parameters.
- Model card license: Apache-2.0 for pe_tiny.
- Browser/Python ONNX Runtime support is described by the model card.
- Published results: 94.6% balanced accuracy on DeepDetect-25 faces, with about 65% recall on the newest generators. That miss rate is too high for a stand-alone high-confidence verdict. It may still be useful as a compact baseline for comparative testing.

Reference: https://huggingface.co/Deckard618/imdet

### Not selected for the compact core

- Detectra v3 is too large to bundle into the 8–9 MiB core APK; if it passes evaluation, investigate an optional user-consented 43.7 MB model download with checksum verification and offline caching.
- Smaug AI Image Detector is much larger (439M parameters; its browser-ready quantized build is described as 181 MB) and is not a suitable first Android candidate.
- The 47 MB pe_small and 98 MB resnet50-6ch variants in imdet do not offer a clear enough advantage for the first prototype.

## Generalization warning

A 2026 benchmark study evaluated 23 pretrained detector variants across 12 datasets, 2.6 million images and 291 generators. It reported no universal winner, unstable rankings across datasets, a 37.5–75.0% mean-accuracy range, and very weak average performance on some recent commercial generators. This is why model-card scores alone cannot justify a VIRIFIXO verdict.

Reference: https://arxiv.org/abs/2602.07814

## Required VIRIFIXO evaluation before implementation

1. Pin model file, immutable revision, license texts and SHA-256.
2. Create a locally labelled, source-diverse evaluation corpus using public test datasets and generated/real examples; do not use private user media or upload files to inference providers.
3. Include real phone photos, WhatsApp/JPEG compression, screenshots, paintings, drawings, memes, web images, edited photos, and AI images from multiple current generators.
4. Keep train/calibration/test sources disjoint. Do not tune thresholds on the final test set.
5. Report confusion matrix, precision, recall, specificity, balanced accuracy, ROC-AUC, false-positive rate, per-generator results, and performance after resizing/compression.
6. Benchmark on Samsung Galaxy A16 Android 16: first-run download, model-cache persistence, cold-start, warm inference, CPU/WASM fallback, peak RAM, battery and time per image.
7. Verify by network inspection that only the model is downloaded; no selected image bytes, thumbnails, hashes or derived features are transmitted.
8. Show only calibrated signal levels with limitations. Never call the output proof, never infer AI from missing C2PA metadata, and keep the state NOT TESTED if the model is unavailable or fails.

## Video and audio

An image classifier must not be represented as a video or audio detector. Video would require a separate, hidden local frame-sampling and temporal-evidence design, with no frame thumbnails shown in the report. Audio requires a separate audio-forensics model and dataset. Both remain out of scope for this image-model feasibility spike.

## Current status

- C2PA local provenance: implemented and CI-validated on JPEG and MP4 fixtures in the separate Android candidate.
- AI image detection: candidate research only; no model downloaded into VIRIFIXO, no model bundled, and no AI result shown.
- Malware scanning: still NOT PERFORMED.
- Physical Samsung Galaxy A16 validation of the C2PA candidate: still pending.
