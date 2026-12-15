# VIRIFIXO — Complementarity & Comparative Evaluation Protocol

**Status:** Proposed evaluation protocol. It is not a benchmark result, a claim of superiority, or evidence of a YouTube/Google integration.
**Purpose:** Give YouTube/Google reviewers a fair, reproducible way to determine whether VIRIFIXO contributes useful capabilities alongside platform-native systems such as SynthID and provenance credentials.

## 1. The question to evaluate

The question is not whether VIRIFIXO can replace Google's systems. It should not attempt to replace a platform's first-party watermarking, provenance, moderation, or safety infrastructure.

The question is:

> Does an evidence-centered workflow add measurable reviewer value by bringing together technical file inspection, provenance status, source/context comparisons, transparent limitations, and reproducible case records?

A feature-name comparison is insufficient. The evaluation must compare systems only on tasks they are designed and authorized to perform.

## 2. Capability boundaries

| Evaluation layer | What it can establish | What it cannot establish by itself |
|---|---|---|
| SynthID or another watermark detector | Whether a supported watermark signal is detected under the tool's supported conditions | That every unmarked file is authentic, or that the full real-world context is true |
| C2PA / Content Credentials validation | Whether an available credential/manifest and its signatures validate under the validator's rules | That every statement about the depicted event is true |
| VIRIFIXO file inspection | Observable file/container properties, available metadata, hashes, sampled frames, and explicitly implemented technical indicators | The identity of the creator, the truth of the scene, or manipulation from metadata alone |
| VIRIFIXO source/context review | Whether a tested source contains an earlier or similar candidate and what comparison evidence supports that match | Definitive authorship or the complete history of a media asset |
| Human reviewer | Contextual interpretation using the evidence and independent knowledge | Infallible certainty |

A missing watermark or credential must be reported as **not detected / unavailable**, never as proof of authenticity or manipulation.

## 3. Evaluation questions and test groups

Use a legally usable, documented corpus. Record the source, permission or license, acquisition date, original hash, and any transformations. Keep a held-out set separate from development fixtures.

### Group A — Provenance and watermark handling
- Supported files with valid credentials or known watermark signals.
- Files with no credential or no detectable supported watermark.
- Files whose metadata or credential is incomplete, stripped, malformed, or invalid.
- Files transformed in ways that may affect signal detection, where testing is permitted.

**Measure:** correct status reporting, validation errors, unsupported cases, and whether the interface avoids treating absence as proof.

### Group B — File and media forensics
- Original files with known container, codec, dimensions, and metadata.
- Re-encoded, resized, cropped, or metadata-stripped derivatives.
- Videos with known frame timestamps and audio/video offsets.
- Images with documented edits and unedited controls.

**Measure:** property extraction correctness, timestamp/frame-selection accuracy, hash stability, processing failures, and false alarms. Do not label an edit malicious merely because a file was re-encoded.

### Group C — Source and context
- Assets with a documented earlier public copy.
- Visually similar but unrelated assets.
- Cropped, mirrored, captioned, or recompressed derivatives.
- Cases where no reliable match exists.

**Measure:** candidate retrieval precision, match explanation quality, and correct use of “no match found” or “inconclusive.” Similarity is not proof of common authorship.

### Group D — Reviewer workflow
Give reviewers the same case materials in two conditions:
1. Their existing workflow.
2. The same workflow with the VIRIFIXO evidence summary.

**Measure:** time to reach a documented assessment, evidence omissions, agreement between reviewers, confidence calibration, and rate of appropriate escalation. Use blinded case order where practical and report sample size and uncertainty.

## 4. Required report fields

Every evaluated case should preserve:
- Case ID and original SHA-256 hash.
- File type, size, and supported media properties.
- Acquisition source, timestamp, and permission/license record.
- Tool, detector, and model versions.
- Modules actually run and modules unavailable or skipped.
- Raw observations separately from interpretations.
- Provenance and watermark status, including validation errors.
- Confidence with its meaning and calibration basis; otherwise use “not calibrated.”
- Human reviewer notes and final disposition, if any.
- Processing duration, resource use, and reproducibility outcome.

Never fabricate a confidence score for a module that has not been calibrated. Never describe an unrun module as a completed check.

## 5. Metrics and reporting rules

Report results by task and media category, not as one headline accuracy number.

- Precision, recall, false-positive rate, and false-negative rate where ground truth exists.
- Calibration error and proportion of inconclusive / unsupported cases.
- Retrieval precision for source matches, with match thresholds disclosed.
- Metadata and frame-timestamp correctness against known fixtures.
- Median and p95 processing time, memory use, and cost per case.
- Reviewer time and evidence completeness in the controlled workflow study.
- Repeatability across identical runs and documented environmental differences.

Publish the dataset composition, exclusions, confidence intervals, and known biases. Do not claim superiority from a small or selectively chosen sample.

## 6. Fair comparison with Google's existing capabilities

- Treat Google's systems as valuable first-party capabilities, not as an opponent to defeat.
- Do not infer undocumented capabilities or limitations of Google systems.
- Use public documentation or a reviewer-provided test interface; do not reverse engineer, scrape, or bypass protected services.
- Compare a watermark detector only on watermark-related questions; compare provenance validators only on credential-validation questions.
- Evaluate VIRIFIXO's additional workflow value separately: evidence aggregation, local inspection, source-context review, explainability, and reviewer time.
- If YouTube supplies an approved internal baseline or test set, agree on scope, handling, and metrics before running it.

## 7. Proposed acceptance gates

A pilot should not advance until:
1. Current Android-to-backend YouTube lookup is verified on a physical device with secrets removed from logs.
2. Local media inspection is verified on supported devices and demonstrably does not upload selected media.
3. Each implemented module has fixture tests and an explicit unsupported-case behavior.
4. Evidence reports can be reproduced and their hashes verified.
5. A representative test corpus and evaluation methodology are reviewed.
6. Privacy, retention, deletion, security, and API-policy reviews are complete.
7. An independent reviewer can reproduce a sample of the reported results.

## 8. Reviewer proposition

We invite YouTube/Google to assess VIRIFIXO on a narrow, testable question: whether a separate, evidence-first review layer can reduce investigation friction and make media assessments more transparent without duplicating or replacing platform-native protections.

The appropriate next step would be a scoped technical evaluation using an agreed test set and success criteria. Acquisition, licensing, and partnership are distinct commercial options and should be considered only after technical diligence.

**No claim is made here that the proposed capabilities are all implemented, that any benchmark has been passed, or that YouTube/Google has approved, requested, or endorsed this work.**
