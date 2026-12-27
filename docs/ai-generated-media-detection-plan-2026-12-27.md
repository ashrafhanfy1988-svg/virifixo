# VIRIFIXO AI-Generated Media Detection Plan

Status: proposal for isolated preview development; no detector is connected yet.

## Product requirement

Make AI-generated and AI-manipulated media detection a first-class result for both images and videos. The user-facing report must distinguish:

- **AI-generated indicators detected** — evidence supports a synthetic-origin assessment.
- **AI-manipulation indicators detected** — evidence supports an AI-assisted edit/manipulation assessment.
- **No indicators detected** — the tested detector did not find indicators; this is not proof of camera origin or authenticity.
- **Inconclusive** — signals conflict, confidence is insufficient, or the media is outside validated coverage.
- **Not analyzed** — no applicable detector ran.

Never infer AI generation from missing EXIF, file metadata, visual style, or SHA-256. A SHA-256 digest identifies file bytes only.

## Proposed analysis pipeline

1. **Input and privacy boundary**
   - Keep local media local by default.
   - If a remote inference service is later required, make the upload explicit and consent-gated; explain retention and processing before upload.
   - Record media type, dimensions/duration, codec/container, transformations, and which analysis stages actually ran.

2. **Provenance and credentials**
   - Check for C2PA Content Credentials when present and validate signatures/manifests.
   - Report credential presence, signature/validation outcome, issuer claims, and any tampering/ingredient history separately.
   - Missing credentials mean provenance is unavailable, not that media is AI-generated or fake.
   - C2PA provenance is not a general-purpose AI detector.

3. **Image detector**
   - Benchmark multiple candidate detectors rather than selecting a model from headline accuracy.
   - Calibrate thresholds on held-out real and synthetic images.
   - Test full-frame generation and local AI edits independently.
   - Return a calibrated score/range, model/version, coverage caveats, and tested transformations.

4. **Video detector**
   - Do not classify a whole video from one sampled frame.
   - Sample frames across the timeline and use a video/temporal model or validated aggregation method.
   - Report frame coverage, temporal coverage, and whether audio was analyzed (default: not analyzed).
   - Distinguish fully synthetic video from AI-edited segments where the model supports that distinction.

5. **Evidence report**
   - Keep Safety, Authenticity/AI Detection, and Source separate.
   - Show the result and next action first; expose model details, coverage, evidence, and limitations in the expanded report.
   - Never present a detector score as a probability of truth unless calibration has been measured and documented.

## Acceptance-test matrix

Build a versioned, hash-deduplicated evaluation set containing:

- Real camera images and videos from varied devices, lighting, subjects, and environments.
- AI-generated images and videos from multiple current generator families.
- Real media with AI-assisted edits, inpainting, face replacement, and localized modifications.
- Real media with ordinary edits: crop, resize, color correction, screenshots, subtitles, recompression, and social-platform transcoding.
- Difficult negatives: diagrams, screenshots, scanned documents, CGI, animation, artwork, and heavily processed photography.

Split by source, generator, and capture session to avoid leakage. Keep a sealed holdout set for final acceptance.

Measure at minimum:
- False-positive rate on real media (especially photos, screenshots, diagrams, documents, and CGI).
- Precision, recall, F1, ROC-AUC/PR-AUC, and calibration error.
- Per-generator and per-edit-family performance.
- Robustness after resizing, cropping, blur, screenshotting, and re-encoding.
- Video-level performance and frame-level coverage.
- Latency, memory, browser/device compatibility, and inference cost.

A model is not eligible for user-facing detection until its false-positive rate and coverage are acceptable on the sealed holdout set. Publish limitations and thresholds alongside the model version.

## Current implementation boundary

The UI-only change in PR #113 makes the status visible but intentionally says **Not analyzed**. It does not add a detector, model weights, upload path, or server inference. Runtime acceptance testing is still required after the UI change is deployed to the isolated preview.

## Research references

- AIGIBench, NeurIPS 2025: https://proceedings.neurips.cc/paper_files/paper/2025/hash/fb693c67f61e5321746ffce8b6fdd2d0-Abstract-Datasets_and_Benchmarks_Track.html
- DailyBench (2026): https://arxiv.org/abs/2607.24016
- REALIS dataset and robustness protocol (2026): https://arxiv.org/abs/2609.32734
- DF26 modern AI-video benchmark: https://cmp.felk.cvut.cz/~cechj/DF26/
- Content Authenticity Initiative open-source SDK: https://opensource.contentauthenticity.org/
- Google Credentio C2PA library announcement (2026): https://developers.googleblog.com/introducing-credentio-open-source-c-library-for-c2pa-content-credentials-from-google/
