# VIRIFIXO — Company Demonstration Test Matrix

**Status:** Draft test plan; not evidence that every listed detector is implemented.  
**Purpose:** Prepare a repeatable, honest live demonstration for technical evaluators.  
**Execution rule:** Record the exact app build, package ID, signing-certificate SHA-256, APK SHA-256, device/Android version, test input hash, result, and timestamp for every run.

## 1. Demonstration sequence

1. Open the Android app and show the product identity, language, and privacy notice.
2. Run a public YouTube URL check. Show only metadata actually returned by YouTube Data API; explain that metadata retrieval does not inspect the video's audiovisual bytes or prove the channel owner's real-world identity.
3. Open the Smart Report Center and walk through all ten sections.
4. Run local image and video checks only where the current build exposes those controls. Show file size, image/video dimensions, video duration, available EXIF, and the exact-file SHA-256 fingerprint. Explain that these are descriptive evidence fields, not safety or authenticity verdicts. Do not demonstrate video frame extraction; it is intentionally removed from the current workflow.
5. Run SafeLink against benign and deliberately suspicious **non-live test strings**. Do not open the URLs. Explain that local URL heuristics are not a threat-intelligence lookup or antivirus scan.
6. Demonstrate QR text/image handling only if the device build supports it; do not automatically open a decoded destination.
7. Finish with limitations, privacy/data-flow explanation, and reproducibility evidence.

## 2. Media demonstration fixtures

Use original, permission-cleared fixtures created specifically for the demonstration. Keep a manifest containing filename, SHA-256, creator/source, creation method, and the exact claim being tested. Never present a staged fixture as a real factory, real incident, or genuine news footage.

| ID | Fixture | What the evaluator should see | Honest expected status |
|---|---|---|---|
| IMG-01 | Clearly labeled AI-generated factory interior image | Image dimensions, file size/type, locally available metadata, and SHA-256 | AI-generation classification remains **NOT ANALYZED** unless a validated detector is actually integrated |
| IMG-02 | Composite image made from two factory photographs | Metadata, pixel dimensions, file size, and SHA-256; no forensic image classifier is claimed | Composite/manipulation verdict remains **NOT ESTABLISHED** unless a validated detector identifies it |
| IMG-03 | Untouched camera photograph of a factory | Baseline metadata and image handling | No claim of authenticity based only on EXIF or appearance |
| VID-01 | Short, clearly labeled AI-generated factory video | File size/type, duration, dimensions, SHA-256, and explicit NOT TESTED states; no frame extraction | AI-video detection remains **NOT ANALYZED** unless a validated detector is integrated |
| VID-02 | Edited video assembled from permitted factory clips | File properties, duration, dimensions, and SHA-256 only; no frame extraction or forensic visual classification | Editing/fabrication verdict remains **NOT ESTABLISHED** |
| VID-03 | Ordinary unedited sample video | Baseline file handling and metadata-only report generation | No claim that the depicted event is true |

For every media fixture, preserve the original file and compare its SHA-256 before and after testing. Do not upload local media unless a separately reviewed feature and explicit user consent authorize it.

## 3. Link-safety test cases

Use inert examples and never visit them during the demonstration.

| ID | Input pattern | Purpose | Expected behavior |
|---|---|---|---|
| URL-01 | `https://www.example.com/` | Benign baseline | Parse and report available structural signals; do not guarantee safety |
| URL-02 | `http://example.com/login` | Plain HTTP | Explain the transport-security warning |
| URL-03 | `https://example.com@evil.example/` | User-info confusion | Flag or reject the deceptive authority structure |
| URL-04 | `https://xn--pple-43d.example/` | Punycode / look-alike review | Surface internationalized hostname for careful review; do not assert impersonation without evidence |
| URL-05 | `https://example.com/?next=https%3A%2F%2Fevil.example` | Redirect-parameter indicator | Explain that a redirect parameter is only an indicator; no redirect is followed |
| URL-06 | `javascript:alert(1)` | Unsupported scheme | Reject; never execute |
| URL-07 | `http://127.0.0.1/` | Local/private destination | Reject or flag according to the implemented guardrails |

All URL fixtures are inert strings. Do not use real credential-harvesting pages, live malware hosts, or real users' private links. The local SafeLink analyzer does not resolve DNS, fetch destinations, follow redirects, inspect page content, query reputation services, or scan for malware unless a separately reviewed integration is added and verified.

## 4. YouTube metadata and report checks

- Use a public video that is permitted for demonstration and record its URL and test date.
- Confirm that the returned title, channel title/ID, video ID, publication date, duration, and public statistics are displayed only when actually returned by the API.
- Verify that unavailable fields are shown as unavailable, not fabricated.
- Verify that metadata retrieval is not described as malware scanning, deepfake detection, channel-account security inspection, or proof of real-world identity.
- Confirm the Smart Report Center displays these ten indexed sections:
  1. Verification Summary
  2. Channel & Video Identity
  3. Video Details
  4. Image & Video Analysis
  5. Audio Analysis
  6. Source & Provenance
  7. Link Safety
  8. Warnings & Risks
  9. Recommendations
  10. Inspection Details
- Confirm unsupported checks remain explicitly marked **NOT ANALYZED**, **NOT PERFORMED**, **NOT ESTABLISHED**, or **NOT CHECKED**.

## 5. Security and privacy boundaries

- No exploit, payload execution, credential collection, account access, or testing against third-party systems.
- No real malware samples on the owner's phone. Malware scanning must remain **NOT PERFORMED** until a licensed, maintained scanning engine is integrated and independently validated.
- Account compromise detection must remain **NOT CHECKED** unless an authorized platform signal is implemented.
- AI-generated/manipulated media detection must not be marketed as available until a detector is integrated and evaluated on a documented, representative dataset with false-positive and false-negative measurements.
- A file signature/header check is not antivirus and does not prove a file is safe.
- A low-indicator SafeLink result is not a safety guarantee.
- Keep all local media on-device; disclose any future network lookup before use.
- VIRIFIXO is an independent project and must not imply affiliation, endorsement, or approval by YouTube, Google, Meta, OpenAI, or another platform.

## 6. Acceptance record

For each case, record:

- Date/time (with timezone)
- App version and package ID
- APK SHA-256 and signing certificate SHA-256
- Device model and Android version
- Fixture ID and SHA-256 (where applicable)
- Expected behavior and observed behavior
- Pass / fail / blocked / not implemented
- Screenshot or screen recording reference
- Defect ID and retest result

**Release gate:** This matrix is a preparation document only. It does not authorize merging, public deployment, Play Store submission, production API changes, billing, outreach, or installation of a new APK. A build must pass head-matched CI, package/signature/hash checks, and physical-device acceptance before it can be considered for installation.
