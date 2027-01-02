# RAIW 578-image benchmark results — 2027-01-02

## Decision

**Experimental candidate only. Do not expose a binary “AI-generated / original” verdict as a definitive fact.**

The RAIW source-pipeline classifier completed its public 578-image CPU benchmark successfully in GitHub Actions run [53272502036](https://github.com/ashrafhanfy1988-svg/virifixo/actions/runs/53272502036). This establishes that the pinned package and model execute on a free CPU runner against the benchmark corpus. It does not establish general-world accuracy or Android runtime compatibility.

## Pinned candidate

- Package: `raiw-source-classify==0.13.2`
- Model: `wiltodelta/raiw-source-classify`
- Model revision: `2816077edfdd26f201e3d9c41b349c7e1da85f67`
- Model SHA-256: `ea7cae972b4bd300653692a9a2ace5a88e6bd896a473c2424bf70cfdf2d53a77`
- License reported by benchmark: Apache-2.0
- Weights: 61.34 MB
- Runtime: NumPy + ONNX Runtime CPU
- Median CPU inference time: 1,266.2 ms per image

## Benchmark composition

- 200 non-AI examples: camera photographs, UI screenshots, scientific diagrams, and scanned documents.
- 125 native AI examples: 25 each from Flux, Google, Midjourney, OpenAI, and Stable Diffusion.
- 253 transcoded / crowd-arena AI examples: ByteDance, Flux, Google, Ideogram, Midjourney, OpenAI, Stable Diffusion, and xAI.
- Total: 578 images.

## Measured results

| Metric | Result |
|---|---:|
| Non-AI false positives | 0 / 200 (0.0% FPR) |
| Native AI recall | 120 / 125 (96.0%) |
| Transcoded / arena AI recall | 201 / 253 (79.4%) |
| Combined AI recall | 321 / 378 (84.9%) |
| Benchmark precision | 100.0% |
| Provider attribution, all AI | 40.7% |
| Provider attribution when classified | 48.0% |

The 100% precision is only the observed result on this benchmark set and is not a guarantee for unseen images. The 0/200 false-positive result is also limited to these 200 non-AI examples.

## Per-provider observations

| Provider family | Samples | AI recall | Exact provider attribution |
|---|---:|---:|---:|
| ByteDance | 6 | 33.3% | 0.0% |
| Flux | 60 | 83.3% | 60.0% |
| Google | 82 | 92.7% | 29.3% |
| Ideogram | 27 | 96.3% | 74.1% |
| Midjourney | 54 | 87.0% | 37.0% |
| OpenAI | 60 | 86.7% | 41.7% |
| Stable Diffusion | 58 | 89.7% | 50.0% |
| xAI | 31 | 51.6% | 0.0% |

## Product implications

1. Report the result as **“AI-generation pipeline indicators detected”** with model version, confidence, scope, and benchmark caveat—not “AI fake confirmed”.
2. A non-detection must be **“No AI-generation signal detected by this model”**, not “original” or “authentic”.
3. Provider attribution must be optional and shown only when the model's own attribution threshold is met; given 40.7% overall attribution, it must not be treated as dependable source identification.
4. The model is not a general image-edit/manipulation detector. A separate manipulation detector and evaluation corpus are required.
5. The model does not verify C2PA, invisible watermarks, authorship, or scene truth.
6. The 61.34 MB weights are not suitable for bundling blindly into the compact APK. Android must use a separate model-download flow with explicit user notice, SHA-256 verification, storage checks, and fully local inference—or the feature remains unavailable.
7. The CPU median of 1.27 seconds was measured on a hosted runner, not on the Samsung Galaxy A16. Device latency, memory, thermal behaviour, and battery impact remain unknown.

## Android runtime status

The isolated Chaquopy + NumPy + Pillow + ONNX Runtime Android proof-of-concept built an APK. Its GitHub Actions emulator job failed before test execution because ADB could not find `emulator-5554` and timed out waiting for the emulator to boot. This is an environment/boot failure, not evidence that RAIW inference works or fails on Android.

**Android inference remains unverified.** The next validation must boot a supported emulator or use a physical test device, then verify model SHA, local image inference, memory use, cold/warm latency, offline operation, and fail-closed report behaviour.

## Evidence

- Benchmark run: https://github.com/ashrafhanfy1988-svg/virifixo/actions/runs/53272502036
- Artifact: https://github.com/ashrafhanfy1988-svg/virifixo/actions/runs/53272502036/artifacts/18454409723
- Android runtime POC run: https://github.com/ashrafhanfy1988-svg/virifixo/actions/runs/53271443683

## Acceptance status

- [x] Pinned package and model loaded on CPU.
- [x] Public 578-image benchmark completed.
- [x] Results artifact uploaded.
- [ ] Independent benchmark reproduction / second holdout corpus.
- [ ] Android emulator runtime inference.
- [ ] Samsung Galaxy A16 runtime inference and performance validation.
- [ ] Separate image manipulation detector.
- [ ] User-facing report adapter and UI integration.
- [ ] Website integration and browser/device acceptance.

**Release gate:** Keep the feature labelled experimental and unavailable in the user-facing report until the Android and website acceptance gates pass.