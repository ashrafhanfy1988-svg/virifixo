# VIRIFIXO
## Evidence, not assumptions.

**Confidential product introduction — draft for review**

### An independent evidence workflow for digital content

VIRIFIXO is a prototype that helps users review available source context, selected local media observations, URL/QR indicators, and explicit verification limits in one understandable report.

The user experience is intended to answer a practical question before opening or viewing content: **What has actually been checked, what warning signs were found, and what remains unknown?**

### Demonstrable workflows

**Public web demo**
- Retrieve public YouTube video and channel metadata through the YouTube Data API v3.
- Inspect selected image files locally and display available EXIF/metadata.
- Preview and sample selected video files locally.
- Present source and technical observations with clear limitations.

**Separate Android preview**
- Dedicated check flows for supported content types.
- Local URL-text indicators and QR payload review in preview candidates.
- A unified evidence-report workflow, including separation between new checks.
- SHA-256 fingerprinting to identify the exact file bytes that were hashed.

The Android application is a private/test preview, not a public Google Play release. Exact capabilities vary by APK and branch.

### Important capability boundaries

VIRIFIXO does **not currently provide** a validated AI-generated/deepfake detector, antivirus engine, comprehensive malware scan, verified identity or original-uploader attribution, or official YouTube/Meta/TikTok integration.

URL and QR heuristics are review indicators, not proof that a destination is safe or malicious. Public YouTube metadata does not scan the video stream. File metadata and SHA-256 do not prove authenticity.

When a check has not been performed, the report should say **Not verified** rather than imply a clean result.

### Why this may be useful to a technology partner

- **One understandable report:** source context and available technical observations in a consistent workflow.
- **Transparent uncertainty:** distinguish checks performed, indicators found, and checks not performed.
- **Local-first direction:** selected media inspection is designed to occur on the user's device.
- **Potential complement:** a future verification entry point could complement existing platform moderation, provenance, and AI-detection systems.

### Proposed discussion

We welcome a technical evaluation and discussion of potential collaboration, product integration, licensing, or other suitable partnership models. Any integration would require technical, security, privacy, and product review by the relevant organization.

### Demonstration and source

- Public demo: https://ashrafhanfy1988-svg.github.io/virifixo/public/
- Preview used for review: https://virifixo-desktop-preview.onrender.com/
- Source repository: https://github.com/ashrafhanfy1988-svg/virifixo

**Version note:** The public presentation source has been labelled 6.0, while the public backend source has been labelled 5.5. Confirm live versions before a demonstration. There is no public Play Store listing at this time.

**No affiliation, endorsement, API approval, or existing partnership by OpenAI, Google, YouTube, Meta, TikTok, or any other company is implied.**
