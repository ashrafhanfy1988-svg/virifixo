# VIRIFIXO Competitive Capability Map and Product Roadmap

Status: proposed roadmap and competitive research only. None of the proposed integrations or detection capabilities in this document should be represented as implemented until separately built and tested.

## Product direction

VIRIFIXO should become an independent, evidence-led media verification workspace that combines provenance checks, forensic indicators, source/context research, multimodal synthetic-media screening, and user-facing cyber-safety checks. It should not claim that any single detector proves a file authentic or fake.

The design principle is layered evidence:
1. Provenance and watermark signals.
2. File and metadata inspection.
3. Visual/audio forensic and AI-manipulation signals.
4. Source history and reverse-search corroboration.
5. Context, chronology, and claim verification.
6. Safe handling of links, QR codes, and suspicious files.

## Competitor capability map

### Google SynthID and Content Credentials / C2PA
Observed capability direction:
- Invisible SynthID watermarks embedded in supported Google-generated image, audio, video, and text content.
- Detector workflow for identifying SynthID in supported media and partner ecosystems.
- Google has also expanded its verification direction to Content Credentials / C2PA checks; C2PA can carry signed provenance and edit-history information.

VIRIFIXO opportunity:
- Add a provenance panel that checks SynthID where an authorized public verification interface/API is available, and reads C2PA manifests/signatures using compatible libraries.
- Clearly distinguish "recognized watermark", "valid signed provenance", "invalid/modified credential", and "no supported credential found".
- Never interpret absence of SynthID/C2PA as proof that media is authentic or fake.
- Do not reverse engineer private endpoints or imply Google endorsement.

References:
- https://deepmind.google/models/synthid/
- https://c2pa.org/

### Clarity (Israeli-origin deepfake detection company; reported acquisition by Deel in 2026)
Observed capability direction:
- AI manipulation detection across images, video, and audio.
- Encrypted watermarking / media authentication positioning.
- Workflow and API integrations for publishers, intelligence users, and enterprises.

VIRIFIXO opportunity:
- Build a clearly scoped multi-modal manipulation review pipeline: image, sampled video frames, and audio track as separate evidence types.
- Add frame-level and segment-level findings with timestamps, method, confidence, and limitations.
- Add provenance/authorship protection as a separate opt-in capability, never conflated with detection.
- Investigate lawful commercial API/licensing options only if a future budget is approved.

Reference:
- https://www.getclarity.ai/
- https://www.timesofisrael.com/us-israeli-payroll-unicorn-buys-tel-aviv-ai-cyber-startup-to-combat-fake-hires/

### AI Light (Israeli)
Observed capability direction:
- Orchestration of multiple specialist AI detection engines.
- Detection focus includes deepfakes, manipulated media, fake advertisements, and impersonation.
- C2PA signing and encryption for media capture/protection.

VIRIFIXO opportunity:
- Design a detector orchestration layer with pluggable providers, independent result normalization, and a disagreement view.
- Show which engines were actually run, their versions, supported media types, and confidence values; never invent a score when no engine ran.
- Add optional signing/provenance capture for newly created evidence packages, with explicit user consent and key management.
- Treat multi-engine agreement as stronger corroboration, not certainty.

Reference:
- https://www.ailight.ai/

### InVID / WeVerify
Observed capability direction:
- Video keyframe extraction and reverse search.
- Reverse image search across multiple engines.
- Metadata and forensic filters, magnification, contextual/social search, OCR, fact-check search, and cross-network analysis.

VIRIFIXO opportunity:
- Expand beyond five evenly sampled frames: scene-change/representative keyframes, contact sheets, frame similarity, and selectable reverse-search actions.
- Add OCR and visible-text extraction with language detection.
- Add source-context and fact-check lookup links, preserving source URLs and timestamps.
- Keep external search opt-in and disclose which image/frame is sent to which provider.

References:
- https://www.invid-project.eu/tools-and-services/invid-verification-plugin/
- https://weverify.eu/verification-plugin/

### Hive
Observed capability direction:
- AI-generated image/video and face-swap/deepfake classification.
- Confidence scores and likely generator/model labels in supported workflows.

VIRIFIXO opportunity:
- Optional provider adapter for image/video screening.
- Display classification, confidence, model/provider, scan time, and media segment; preserve raw response securely only as necessary.
- Use calibrated thresholds and test false-positive/false-negative rates before offering user-facing risk labels.

Reference:
- https://docs.thehive.ai/docs/ai-image-and-video-detection

### Reality Defender
Observed capability direction:
- API screening for audio, video, and images.
- Results categorized as authentic, suspicious, or manipulated with supporting detail.
- Enterprise and recorded-media workflows.

VIRIFIXO opportunity:
- Optional independent second-opinion engine for audio/video/image.
- Audio deepfake screening, voice-clone indicators, and segment-based reporting.
- Provider integration must be opt-in, cost-controlled, and transparent about uploading media to a third party.

Reference:
- https://www.realitydefender.com/product/realapi

### Other adjacent capabilities to benchmark
- Sensity: multimodal deepfake and identity-manipulation detection.
- Deepware: video-focused deepfake screening.
- Truepic and C2PA ecosystem: trusted capture and content provenance.
- Cyabra: coordinated inauthentic account and social narrative analysis.
- Pindrop / Resemble AI: synthetic voice and audio fraud detection.

These are research targets, not commitments to integrate every vendor.

## Proposed VIRIFIXO capability architecture

### A. Provenance and origin
- C2PA Content Credentials reader and signature validation.
- Supported SynthID verification workflow where permitted.
- EXIF/XMP/IPTC metadata extraction, normalization, and consistency checks.
- File hash (SHA-256) and evidence-chain record.
- Optional signed evidence package and provenance export.

### B. Media forensics and synthetic-media indicators
- Image manipulation screening and localized heatmap/region annotations where a validated model supports them.
- Video scene-change keyframes, frame-level screening, duplicate/near-duplicate frame comparison, and temporal consistency checks.
- Audio deepfake/voice-clone screening, speech/music separation only where licensed and technically validated, and audio/video synchronization review.
- Detector orchestration with provider/version/confidence/disagreement reporting.
- No universal "real/fake" verdict; report evidence and uncertainty.

### C. Source and context investigation
- Reverse image search and reverse keyframe search through user-triggered external providers.
- OCR, translated visible text, and extraction of embedded captions where technically supported.
- Public source chronology, repost/earliest-found context, and duplicate matching.
- Fact-check and cross-network lookup links with citations and retrieval timestamps.
- Claim/context review kept separate from file-forensics results.

### D. Cyber safety
- SafeLink structural URL analysis, redirect-risk warnings, and privacy-preserving URL redaction.
- QR Shield local decoding and non-executing payload inspection.
- MediaGuard: suspicious file indicators, file-type consistency, archive/active-content warnings, and optional licensed malware scanning.
- Android app safety: secure update channel, dependency monitoring, least privilege, secure local storage, and clear permissions.
- Important: heuristic checks are not antivirus. Real malware scanning requires a vetted engine, update feed, licensing, sandboxing, and a separate privacy/cost decision.

### E. Evidence reports and professional workflow
- Unified evidence timeline combining file metadata, provenance, detector outputs, keyframes, and source/context findings.
- Arabic and English reports with methodology, limitations, timestamps, file hash, and provider references.
- Exportable evidence bundle with original-file hash and chain-of-custody notes.
- Case workspace for journalists and organizations, with notes and review history.
- Clear privacy controls: local-first by default; each external upload/API provider requires separate disclosure and affirmative consent.

## Suggested delivery order

1. Foundation and hardening: resource limits, file signature/type validation, dependency inventory, test automation, privacy/network audit.
2. Provenance: C2PA parsing/validation and a SynthID verification workflow subject to supported access.
3. Investigation: scene-change keyframes, OCR, reverse-search actions, and source chronology.
4. Detection adapters: benchmark providers on a labeled test corpus; integrate only providers whose accuracy, privacy, legal terms, and costs are acceptable.
5. Audio and multimodal: audio deepfake screening, voice-clone indicators, lip-sync/audio-video consistency.
6. Cyber protection: MediaGuard with a properly licensed malware-scanning backend; SafeLink and QR Shield hardening.
7. Enterprise readiness: evidence-chain reports, role-based access, audit logs, retention/deletion controls, and security review.

## Acceptance criteria before claiming a capability
- A written scope and limitations statement.
- Reproducible test corpus with representative authentic, edited, AI-generated, recompressed, cropped, and adversarial examples.
- Measured false-positive and false-negative rates by media type and relevant demographic/content conditions where applicable.
- Tests on Android and desktop browsers, including low-memory devices.
- Network inspection proving local-only behavior where promised.
- Explicit third-party consent and retention disclosure for any cloud scan.
- No claim of antivirus, authenticity certification, or universal deepfake detection without independent validation.

## Competitive positioning

VIRIFIXO should differentiate through the combination of:
- YouTube public-source metadata review;
- local-first file inspection and privacy-aware workflow;
- provenance/watermark checks;
- multi-provider forensic signals with transparent disagreement;
- journalist-oriented source/context investigation;
- Arabic/English evidence reports;
- link, QR, and file-safety review.

This combination is the strategic opportunity. It is a roadmap, not a claim that all these capabilities currently exist.
