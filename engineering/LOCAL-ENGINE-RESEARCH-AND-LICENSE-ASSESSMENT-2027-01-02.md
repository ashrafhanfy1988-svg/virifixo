# VIRIFIXO Local Engine Research and Licensing Assessment — 2 January 2027

## Decision
Do not connect a detector merely because source code or a model checkpoint is publicly downloadable. For VIRIFIXO, an engine must pass all of these gates before it is advertised as a detection capability:
1. Commercial redistribution / use rights cover the code, model weights, backbone, and training data terms.
2. It can run locally on the target device or on a user-controlled local workstation without uploading private media.
3. Reproducible evaluation exists on independent and recent generators, social-media recompression, crops, resizes, codecs, languages, and benign edge cases.
4. The report can expose model name/version, input scope, preprocessing, score calibration, threshold policy, evidence, and known blind spots.
5. A model failure, unsupported format, or out-of-distribution input must return NOT TESTED / INCONCLUSIVE, never ORIGINAL / SAFE.

## AI-generated image detection

### SimLBR — research candidate, not yet integrated
- Project: https://github.com/mvrl/SimLBR
- Model card: https://huggingface.co/MVRL/SimLBR
- The model card lists MIT for the released detector head and reports benchmark averages of 88.4% accuracy on AIGCDetectionBenchMark (16 subsets) and 91.1% on GenImage (8 subsets).
- Important qualification: only the small MLP head is distributed; the DINOv3 ViT-L/16 backbone is a separate Meta download under the DINOv3 license. The model card itself notes a GenImage ADM evaluation data-loading bug in the paper and gives corrected reproduced figures.
- Engineering conclusion: promising for a desktop/local workstation research prototype, but not an Android-first module. The full backbone and its separate license, download terms, footprint, hardware requirements, and preprocessing must be checked before packaging. Benchmark figures are not a guarantee on new image generators or edited images.
- Current VIRIFIXO status: NOT INTEGRATED; report must remain NOT TESTED.

### SuSy — possible controlled lab candidate, not yet approved
- Project: https://github.com/HPAI-BSC/SuSy
- Model card: https://huggingface.co/HPAI-BSC/SuSy
- The model card lists Apache 2.0, 12.7 million parameters and a 51.4 MB TorchScript checkpoint. It classifies authentic images and five specific generator families / versions (two Stable Diffusion models, two Midjourney versions and DALL·E 3).
- Its own model card explicitly excludes traditional manual edits, inpainting, and generator attribution for models absent from its training set; it also warns about training-source bias and changing generator distributions.
- The dataset card states that source images carry multiple licenses and that the dataset is not intended for legal or forensic authenticity analysis.
- Hugging Face's repository file scan marks the TorchScript checkpoint as suspicious due to pickle imports. This is not proof of malware, but it is a supply-chain warning.
- Engineering conclusion: this is the most plausible compact image candidate found so far for an isolated lab evaluation, not for immediate product use. Do not load or package the checkpoint until it has been inspected and safely converted/rebuilt (prefer a non-executable tensor format), its dataset/model rights are reconciled, and it passes a current-generator plus recompression/crop benchmark. It cannot stand in for a manipulation detector.

### TruFor — image manipulation research, excluded from commercial bundling
- Project: https://github.com/grip-unina/TruFor
- TruFor is a forensic image manipulation localization model that combines RGB features with a noise-sensitive fingerprint and can return a pixel-level localization map, whole-image integrity score and reliability map.
- The official repository license limits use, reproduction and modification to informational and nonprofit purposes. The maintainers reiterated the nonprofit restriction when providing model weights.
- Engineering conclusion: technically relevant for localized image manipulation, but not suitable for commercial VIRIFIXO distribution without a separate commercial license. Its older research benchmark must also be supplemented with current editing, generative fill, social-media and recompression tests.

## Deepfake video detection

### xdfdet — not suitable for commercial bundling without additional rights
- Project: https://github.com/mertkayacs/xdfdet
- Code is MIT, but released model weights are CC BY-NC 4.0 because the training dataset terms are non-commercial. Commercial use of weights requires rights-holder permission.
- The project describes eight EfficientNet-B4 checkpoints and Grad-CAM facial-region explanations. Its own FAQ reports AUC 0.60–0.66 on 398 unseen DFDC videos, with 15%–36% of fakes detected. This is a strong warning against treating its score as a general-purpose deepfake verdict.
- Engineering conclusion: do not redistribute or use the weights commercially without written permission. Even with permission, test on current generators and social-media-transcoded video before integration.

### FakeSTormer — academic-only license
- Project: https://github.com/10Ring/FakeSTormer
- The repository states that the software is licensed under the SNT academic license.
- Engineering conclusion: exclude from a commercial VIRIFIXO distribution unless a separate commercial license is obtained. Pretrained model and dataset rights must also be reviewed.

## AI audio / synthetic speech detection

### Open-weights benchmark review
- Benchmark: https://github.com/podonos/audio-dfd-benchmark
- The benchmark distinguishes independently run submissions from vendor-submitted prediction files; its README explicitly warns that it cannot verify how vendor-submitted predictions were produced.
- Its open-weights table lists several Apache-2.0, BSD-3-Clause and MIT models, but many older baseline systems score poorly on current TTS/voice-cloning data. It also lists a stronger Pella checkpoint under a Community License, free below a stated annual-revenue threshold and requiring a commercial license above it; download is gated.
- The benchmark reports that legacy and newer baseline generations do not generalize to modern commercial TTS systems. One non-commercial system also exhibits a very high false-negative rate despite a low false-positive rate.
- Engineering conclusion: no audio model is selected for product use yet. Review exact model cards and weights, obtain permission where needed, and build an independent English/Arabic and noisy-channel benchmark before adding a verdict.

## Antivirus / malware scanning

### ClamAV — viable research direction, not an Android integration claim
- Official project: https://www.clamav.net/about
- Official documentation: https://docs.clamav.net/manual/Usage/Scanning.html
- Source license: GPLv2, as stated by Cisco Talos: https://github.com/Cisco-Talos/clamav
- ClamAV is a signature-based scanning toolkit with a command-line scanner, libclamav, clamd, and signed CVD signature databases maintained by Cisco Talos. Its official documentation says real-time on-access protection through ClamOnAcc is Linux-only and cautions that ClamAV is not a traditional endpoint-security suite.
- Engineering conclusion: consider a user-controlled local desktop companion or an isolated GPL-compliant scanner component first. Do not claim Android device-wide antivirus. For any local file scanner, include signature database timestamp/version, engine version, scanned byte count, archive/recursion limits, scan errors, and an explicit partial-scan status.
- Do not upload samples to external malware submission services. ClamAV's own malware-submission documentation states submitted files are retained indefinitely; that workflow is incompatible with VIRIFIXO's current privacy default.

### Android community port — research only
- Project: https://github.com/KEYTRON/ClamGuard
- Its README identifies it as a third-party Android frontend around ClamAV, currently version 0.2.2 / versionCode 4, with arm64-v8a as the only APK target it describes as ready for release. It uses GPL-2.0.
- This is not an official Cisco Talos Android release. ClamAV's own documentation lists tested desktop operating systems and recommends at least 3 GiB RAM and 5 GiB disk for the standard signature database. A ClamAV maintainer also stated that Android / Termux is not a supported environment.
- Engineering conclusion: ClamGuard may be inspected as a community proof-of-concept, but do not copy, embed, or redistribute it without a full source/dependency audit, reproducible build, APK signature review, GPL compliance plan, malware corpus testing, permission review, and device performance testing. It is not an antivirus capability in VIRIFIXO today.

## Integration gates
- No model weights or external services were downloaded or added in this research step.
- No user media was uploaded or transmitted.
- No product engine status was changed; AI image, manipulation, video, audio and antivirus remain NOT TESTED / NOT INTEGRATED.
- Next engineering step: assemble a local benchmark manifest using lawfully redistributable or self-created benign/test media, then run candidate engines locally and record per-domain false-positive and false-negative rates. Keep all model and dataset licenses in a bill of materials before packaging.
