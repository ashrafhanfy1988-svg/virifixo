# AI Media Detector Candidate Review — 2 January 2027

## Decision summary
No AI detector is approved for user-facing claims yet. This review identifies candidates for controlled local benchmarking; it does not establish VIRIFIXO accuracy.

## Image candidates

### Candidate A — RAIW multi-provider source-pipeline classifier (preferred first benchmark)
- Model card: https://huggingface.co/wiltodelta/ai-image-detector
- Package: https://pypi.org/project/raiw-source-classify/
- License shown by the model card/package: Apache-2.0.
- The standalone package uses NumPy and ONNX Runtime on CPU; the offline model bundle is about 61.3 MB. The package supports offline use when weights are pre-downloaded and `RAIW_SOURCE_CLASSIFY_WEIGHTS` points to the local bundle.
- Its published 578-image benchmark reports 84.9% AI recall (96.0% on native AI exports), 0.0% false positives on 200 selected non-AI traps, and about 354 ms CPU inference. These are maintainer-reported results on a small benchmark, not independently verified VIRIFIXO results.
- It can return a synthetic score and an abstaining provider label among ten families; it explicitly cannot authenticate metadata, prove authorship, or decode/verify SynthID or other cryptographic/invisible watermarks.
- The model's own documentation warns that resized/recompressed images and new processing pipelines may reduce confidence or cause abstention. A negative result can miss AI images.
- Preliminary fit: best first candidate for a local desktop/CPU benchmark due to compact weights, Apache-2.0 and ONNX CPU inference. Android integration is not yet established; feature extraction, ONNX Runtime Android compatibility, APK size, CPU/RAM and offline packaging need a separate engineering proof.

### Candidate B — Abacus.AI Smaug-AI-Image-Detector
- Model card: https://huggingface.co/abacusai/Smaug-AI-Image-Detector
- License shown by the model card: Apache-2.0.
- 439M parameters; vision-only EmbeddingGemma-2 derivative.
- Model card reports CPU inference, Apple Silicon and consumer GPU use, with three 528×528 crops per image by default.
- Model-card benchmark claims AUC 0.973 on OpenFake Reddit, 0.991 on OpenFake Core and 0.981 on CommunityForensics. These are publisher-reported figures and must be reproduced on a separate VIRIFIXO holdout corpus.
- Limitations explicitly include evasion by new generators and missed small AI-edited regions. The card says a score is evidence, not proof.
- Preliminary fit: best candidate for a first desktop/local image benchmark; 439M parameters and bfloat16 weights make direct Android APK bundling inappropriate until actual memory, storage, CPU and compatibility measurements exist.

### Candidate C — oscaritocyber/is-it-ai
- Model card: https://huggingface.co/oscaritocyber/is-it-ai
- 22.6M parameters; ONNX/browser-oriented and claims roughly one second per image on a laptop CPU.
- Model card describes the project as non-commercial and says it is intended only as a hint for personal, non-commercial and research use. The model is based on DINOv3 and inherits that license.
- Preliminary fit: useful as a research baseline only; excluded from commercial VIRIFIXO integration unless the rights holder grants appropriate commercial permission.

### Benchmark warning
An October 2026 public benchmark reports that the best open-weights detector in its hidden split detected 48.1% of original AI images at a 1% false-positive operating point and 37.3% of social-media copies. The benchmark's proprietary hosted detector performed materially higher, but VIRIFIXO is not authorized to upload users' media to external services. This demonstrates why headline model-card accuracy cannot be treated as product accuracy.
- Benchmark: https://github.com/wasitaigenerated/ai-image-detection-benchmark
- Hidden split summary: 208 AI and 314 real images; social copies included.

## Video candidates

### xdfdet
- Repository: https://github.com/mertkayacs/xdfdet
- Uses eight EfficientNet-B4 checkpoints and a face-focused pipeline sampling 32 evenly spaced frames, with 12 frame crops per model input.
- Code is MIT, but the released model weights are CC BY-NC 4.0 under FaceForensics++ terms.
- The project documents split/reproducibility limitations and version compatibility constraints.
- Preliminary fit: not suitable for commercial VIRIFIXO release without separate model-weight permission and a new evaluation on current generators. It is a face-manipulation detector, not a general AI-video detector.

### DeepSafe benchmark
- Repository: https://github.com/deepsafehq/deepsafe-bench
- The project's own held-out evaluation of an ensemble of 19 published detectors reports 66.2% recall on fakes and 6.5% false-positive rate on real media; reported catches include only 7.0% for Sora video, 8.0% for Veo and 12.0% for Kling.
- The inference stack requires roughly 20 GB VRAM and downloads around 44 GB of weights/model code.
- Preliminary fit: valuable benchmark/evaluation framework, not a compact on-device production engine.

## Audio candidates

### AudioSeal
- Repository: https://github.com/facebookresearch/audioseal
- MIT license, including weights according to the repository.
- Detects localized watermarks embedded by AudioSeal's watermarking method. It is not a general-purpose detector for every synthetic or cloned voice.
- Preliminary fit: provenance/watermark signal only when a compatible watermark is detected; never report generic "AI audio detected" from absence/presence of an AudioSeal mark alone.

### Open-weights audio benchmark
- Benchmark: https://github.com/podonos/audio-dfd-benchmark
- Its open-weights table lists Pella Research pellav3 at 99.47% accuracy / 0.995 F1 under a Pella Community License, free below $5M annual revenue and requiring a commercial license above that threshold; gated download.
- Other open models in the table are materially weaker on that benchmark; several are non-commercial.
- These results are benchmark-specific and must be checked against independent Arabic/English, telephony, codec, music/noise and current TTS/voice-cloning test sets.
- Preliminary fit: Pella is a candidate for licensing review and controlled offline evaluation only. Do not integrate until the actual weight license, distribution rights, model size, runtime requirements and local inference behavior are verified.

## Recommended evaluation protocol
1. Obtain model code/weights only from official repositories and record exact commit/model revision and license text.
2. Keep all user media local. Do not upload any user-selected file to Hugging Face, a vendor API, or a public benchmark.
3. Use only public/licensed test fixtures and a sealed VIRIFIXO holdout corpus with source/generator separation.
4. Include difficult real negatives: phone photos, screenshots, documents, diagrams, CGI, animation, edited/recompressed social copies.
5. For image models, measure false positives, precision/recall, calibration, performance by generator and robustness after crop/re-encode.
6. For video, do not infer a video-wide verdict from a single frame. Measure temporal coverage and report frame-level evidence separately unless a validated temporal model exists.
7. For audio, separate speech deepfake detection from watermark detection; evaluate Arabic and English speech, multiple codecs, background noise and non-speech audio.
8. Do not expose a model result to users until commercial rights, local runtime, privacy, benchmark thresholds and false-positive review are accepted.

## Current product status
- No candidate above is integrated into VIRIFIXO.
- AI image, video and audio checks remain NOT_TESTED / NOT_ANALYZED.
- This research does not change the production site, Android APK, Render, Cloudflare, YouTube API settings or user files.


## RAIW smoke-test evidence (2 January 2027)
- Workflow: https://github.com/ashrafhanfy1988-svg/virifixo/actions/runs/53269790859
- Package pinned to `raiw-source-classify==0.13.2`; the model bundle was downloaded and its SHA-256 matched the documented value `ea7cae972b4bd300653692a9a2ace5a88e6bd896a473c2424bf70cfdf2d53a77`.
- Public ChatGPT-generated fixture `chatgpt-1.png`: `synthetic_detected=true`, label `openai`, confidence/probability approximately 0.9938.
- Public real-photo control `parrots.png`: `synthetic_detected=false`, label `unknown`, synthetic probability approximately 0.0270; classifier abstained on provider attribution.
- Both inferences ran on a free GitHub Actions CPU runner. No VIRIFIXO user media was uploaded or used.
- This is a two-image smoke test only. It proves the package and weights can load and return structured results in that CI environment; it does not independently validate the model's claimed accuracy, robustness, Arabic media performance, Android compatibility, or suitability for user-facing production decisions.
- Artifact (temporary, 7-day retention): https://github.com/ashrafhanfy1988-svg/virifixo/actions/runs/53269790859
