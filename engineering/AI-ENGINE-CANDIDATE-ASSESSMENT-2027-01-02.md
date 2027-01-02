# AI detector engine candidate assessment — 2 January 2027

## Decision
No AI detector was promoted to a production-ready VIRIFIXO engine in this pass. The current website and Android reports must continue to say NOT TESTED / NOT ANALYZED for AI-generated or manipulated media until a model is integrated locally, its exact weights and licence are pinned, and an independent target-domain benchmark passes. A model card's reported scores are not VIRIFIXO validation.

## Image candidate: Deckard618/imdet — PE-Core T16 `pe_tiny`
- Source: https://huggingface.co/Deckard618/imdet
- Format/runtime: ONNX, intended for ONNX Runtime Web or Python; local browser inference is described by the model card.
- Size: 12.5 MB; 6M parameters; 3 × 256 × 256 RGB input.
- Model-card licence: Apache 2.0 for `pe_tiny` (the separate ResNet50 6-channel model is BSD-3-Clause).
- Publisher-reported metrics: 94.6% balanced accuracy on DeepDetect-25 faces; the card says the PE models miss about 30–35% of recent-generator fakes. Compression, resizing, screenshots, filters and edits change scores.
- Intended-use limitation from the model card: education, research and personal checks; a score is a probability, not proof; do not use as the only basis for consequential decisions.
- Assessment: technically plausible as an optional, experimental image screening signal, but the face-centric benchmark and stated miss rate are insufficient for a general-purpose "AI or real" verdict. Require a VIRIFIXO benchmark including Arabic-market/social-media imagery, non-face scenes, screenshots, edits, compression, real camera images and multiple current generators.

## Audio candidate: Tamarillo/voice-deepfake-guard-small-en v3
- Source: https://huggingface.co/Tamarillo/voice-deepfake-guard-small-en
- Licence: Apache-2.0 according to the model card; the model is English-scoped.
- Format/runtime: ONNX Runtime; the card reports a 122.2 MB INT8 model, 189.4 MB FP16 and 378.6 MB FP32. The INT8 model's publisher-reported CPU latency is 35.6 ms per one-second audio segment.
- Publisher-reported 4-suite zero-touch metrics for small-en: EER 10.49%, AUC 0.9504. However, the card reports only 35.0% recall at 0.50 on its commercial-TTS operating point and very low recall on its held-out Kokoro-800 clean set (3.0% at 0.50). The card also states that active speech pre-filtering is mandatory and language coverage outside English is not formally evaluated for this small-en tier.
- Assessment: not appropriate as the only voice detector, not suitable for claims about Arabic speech, and too large for silent bundling in the current compact Android APK. Could be considered as an opt-in downloadable English-only screening engine after target-language evaluation, VAD integration, threshold calibration and disclosure of its weak spots.

## Image candidate: e3ntity/nonescape
- Source: https://github.com/e3ntity/nonescape
- Repository licence: Apache-2.0. A mini ONNX variant is listed, but its model-card size, preprocessing, calibration and out-of-domain false-positive/false-negative results were not established in this review. The full model file is listed at 2.39 GB.
- Assessment: do not integrate until the mini ONNX artifact's exact size/hash, model card, preprocessing and commercial-use terms are independently verified.

## Excluded / not selected
- `oscaritocyber/is-it-ai`: the model card states that it is non-commercial under the DINOv3 licence; VIRIFIXO's strategic/commercial use case makes it unsuitable without separate rights.
- `TrueSight_Project`: the repository is MIT-licensed and describes offline image/video/audio modules, but the repository currently shows only two commits and no independently substantiated model benchmark in this review. Do not equate its feature claims with a validated engine.
- `SMOGY-Ai-images-detector-ONNX`: the model card states non-commercial use because of training-data provenance; not selected for commercial strategic-readiness.

## Arabic audio candidate: ArabicSpeech/ArA-DF-Baseline
- Source: https://huggingface.co/ArabicSpeech/ArA-DF-Baseline
- Licence: Apache-2.0 according to its model card; language tag is Arabic.
- Architecture: XLS-R 300M wav2vec2 frontend + AASIST backend. The repository lists `xlsr2_300m.pt` and `best_model.pth`; exact file sizes were not established in this review.
- Publisher-reported shared-task baseline EER: 14.54% on Track 1 dialect-generalization test (144,210 utterances) and 27.11% on Track 2 acoustic-robustness test (127,746 utterances). These are error rates, not accuracy.
- Assessment: this is a relevant Arabic-language starting point, but the 300M frontend and reported baseline error rates make it unsuitable for direct bundling into the current compact Android APK. It is worth benchmarking against stronger ArA-DF 2026 shared-task systems, then quantizing/distilling and evaluating on Arabic Gulf dialects before any deployment.

## Video detection
No video model was selected in this review. Running a still-image classifier on selected video frames is not a validated temporal video deepfake detector and must not be reported as one. A video engine needs frame sampling policy, temporal/identity consistency analysis, audio-visual synchrony assessment where applicable, benchmark coverage and false-positive/false-negative measurements.

## Required gate before any detector is enabled
1. Pin model repository, immutable revision, file SHA-256, exact licence and attribution/NOTICE.
2. Confirm the model can run locally without uploading media or invoking third-party inference APIs.
3. Build a representative benchmark with real camera originals, AI generations, edits, screenshots, social-media recompression, Arabic and English speech where relevant, and held-out generators.
4. Measure precision, recall, FPR, FNR, EER/AUC as appropriate, calibration and per-domain failures. Keep model-card claims separate from VIRIFIXO measurements.
5. Use `SCREENING SIGNAL` / `INCONCLUSIVE` rather than "real/fake" when evidence is weak; expose model/version, thresholds, sample coverage and limitations in the report.
6. Do not enable the detector on the main website or release APK until integration tests, local-only privacy tests, report tests and physical-device performance tests pass.
