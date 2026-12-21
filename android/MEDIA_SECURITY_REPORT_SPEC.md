# VIRIFIXO — Unified Security & Media Verification Report

**Status:** Product/engineering specification; not evidence that the listed detectors are implemented.  
**Branch:** `feature/security-authenticity-report`  
**Baseline:** 2026-12-21  
**Release authorization:** Not granted.

## 1. Product objective

Present one understandable report for:
- cybersecurity risks in URLs and files;
- image/video authenticity and manipulation indicators;
- file identity and metadata observations.

The report must distinguish what VIRIFIXO directly observed, what an integrated third-party engine reported, what is only an indicator, and what was not tested.

## 2. Finding status model

Every finding must have exactly one status:

- `DETECTED`: a named check ran and returned a positive result, with source and evidence recorded.
- `INDICATOR`: a heuristic or forensic clue was observed; it is not conclusive.
- `NOT_DETECTED`: a named check ran and returned no positive result. This does not mean the item is safe or authentic.
- `NOT_TESTED`: the check did not run, is unavailable, or is not integrated.
- `ERROR`: the check was attempted but failed; show the reason where safe.
- `INCONCLUSIVE`: the check ran but could not reach a reliable conclusion.

Never convert `NOT_TESTED`, `ERROR`, or missing data into a green/safe result.

## 3. Report sections and alert categories

### A. Cybersecurity
- `PHISHING_URL`: phishing or credential-harvesting URL.
- `MALICIOUS_URL`: URL classified as malicious by a named reputation/threat-intelligence provider.
- `MALWARE_FILE`: malware detected in a file by an integrated scanning engine.
- `SUSPICIOUS_FILE`: suspicious file property or behavior indicator; not a malware verdict.
- `QR_DESTINATION_RISK`: decoded QR destination has a risk finding.

A URL syntax check alone must never be described as malware detection. Do not automatically open a submitted URL. Use reputation lookups or isolated, controlled analysis. Do not execute uploaded files.

### B. AI-generated media
- `AI_IMAGE_INDICATOR`
- `AI_VIDEO_INDICATOR`
- `SYNTHETIC_AUDIO_INDICATOR`
- `PROVENANCE_CREDENTIALS_PRESENT`
- `PROVENANCE_CREDENTIALS_INVALID`
- `PROVENANCE_NOT_FOUND`

AI detector results are probabilistic and provider/model-specific. Absence of Content Credentials is not proof of AI generation. Valid credentials support provenance claims but do not prove that every depicted event is true.

### C. Manipulated / composite media
- `COMPOSITE_IMAGE_INDICATOR`
- `LOCAL_EDIT_INDICATOR`
- `FACE_OR_OBJECT_REPLACEMENT_INDICATOR`
- `VIDEO_FRAME_INCONSISTENCY`
- `AUDIO_VIDEO_SYNC_INDICATOR`

Forensic heuristics (including ELA, edge/noise inconsistencies, lighting/shadow analysis, and frame comparisons) must be labeled as indicators unless independently validated. Five sampled video frames cannot establish that the entire video is authentic or manipulated.

### D. File identity and metadata
- file name, MIME type, byte size, dimensions/duration;
- SHA-256 fingerprint calculated from the inspected bytes;
- available EXIF/container metadata;
- missing, malformed, or conflicting metadata.

A hash identifies the exact inspected file; it does not establish authorship or authenticity. EXIF can be edited or stripped.

## 4. Required finding data contract

Each finding should carry:
- `id`, `category`, `status`, `severity` (`INFO`, `LOW`, `MEDIUM`, `HIGH`, `CRITICAL`);
- `title`, plain-language `summary`, `why_it_matters`, `recommended_action`;
- `check_name`, `engine_name`, `engine_version`, `checked_at`;
- `evidence` (specific observable facts, not unsupported conclusions);
- optional `confidence` only when the engine provides a documented score and its meaning/range is retained;
- `limitations` and `reference_id` for traceability.

Do not invent confidence percentages or combine scores from unrelated engines into a single authenticity score.

## 5. User-facing language

Examples:

- DETECTED: "A threat-intelligence provider classified this URL as phishing. Avoid opening it or entering credentials."
- INDICATOR: "Some image regions show compression inconsistencies. This can have benign causes; further forensic review is recommended."
- NOT_DETECTED: "No malicious classification was returned by the checks that ran. This is not a guarantee of safety."
- NOT_TESTED: "AI-generation analysis was not run because no AI-detection engine is integrated."
- ERROR: "The security lookup could not be completed. No safety conclusion is available."

Avoid absolute labels such as "100% real", "definitely fake", or "virus-free".

## 6. Report layout

1. Header: VIRIFIXO, report ID, date/time, file/link subject.
2. Overall status: "Threat detected", "Review recommended", "No issue detected by checks run", or "Insufficient checks".
3. Four summary cards: Cybersecurity, AI-generated media, Manipulation, File information.
4. Findings list sorted by severity, then status.
5. Evidence details: exact check, engine/source, time, observable evidence.
6. Limitations and checks not performed.
7. Recommended next steps.
8. Integrity details: SHA-256 for local files and report version.
9. Optional user-triggered JSON evidence export containing only recorded session findings, UTC creation time, schema version, checks not performed, and limitations. The export is generated locally; warn that user-entered URLs or contact details may be included and should be reviewed before sharing.

The summary must be computed from findings. A green summary is forbidden if any required high-risk check was not run; use "Insufficient checks" instead.

## 7. Demo test corpus

Maintain a controlled, documented corpus:
- original camera photograph with permission and untouched source;
- AI-generated factory image with generation record;
- composite factory image with both source images and editing record;
- benign URL and known test phishing/malware indicators from safe vendor test datasets;
- representative video with documented source and edit history.

Never use a real victim's credentials, live malware, or unsafe live phishing pages in a company demo. Use harmless test strings and vendor-provided test files in an isolated test environment.

For each case, record expected result, actual result, tool/engine version, test date, SHA-256, false-positive/false-negative notes, and reviewer.

## 8. Acceptance criteria

- The report never claims a detector ran when it did not.
- Every positive result names the check/engine and provides evidence.
- "Not detected" is clearly distinguished from "not tested".
- AI-generated and composite-media findings are probabilistic unless supported by stronger provenance/evidence.
- A local media file is not uploaded unless a separate, explicit user action and approved privacy design permit it.
- No new YouTube API fields, scopes, retention, downloads, exports, or production API behavior are introduced by this report work.
- No production website, Render service, Google Cloud project, API key, quota, or YouTube review configuration is changed by this specification.

## 9. Implementation sequence

1. Implement the report data model and status mapping using only checks that already run.
2. Add the report UI and local report generation for local media.
3. Add tests for every status, including `NOT_TESTED`, `ERROR`, and `INCONCLUSIVE`.
4. Add a local, user-triggered evidence export with explicit scope and privacy disclosure.
5. Integrate threat-intelligence, AI-detection, provenance, and forensic engines only after privacy, licensing, cost, accuracy, and security review.
6. Run the controlled corpus and publish a test evidence register before any external demonstration.

**Important:** This document is a design specification. It does not claim that hacker, virus, AI-generation, or composite-image detection is currently implemented in VIRIFIXO.
