# VIRIFIXO
## Evidence, not assumptions.

**Confidential product introduction — draft for review**

### An independent evidence workflow for digital content

VIRIFIXO is a prototype that helps users review available source context, selected local media observations, URL/QR indicators, and explicit verification limits in one understandable report.

The user experience is intended to answer a practical question before opening or viewing content: **What has actually been checked, what warning signs were found, and what remains unknown?**

### Demonstrable workflows

**Public web demo (published UI; live API currently blocked)**
- The published UI provides workflows for public YouTube video/channel metadata, local image/EXIF inspection, and local video preview (automatic frame extraction removed).
- On 2 January 2027, the Render API health endpoint initially returned HTTP 503, then later returned `ok: true` and `status: ready` (API 5.5). This confirms service configuration readiness only; a live video and channel request have not yet been recorded in this recheck.
- Do not schedule a buyer demonstration of live YouTube retrieval until `/health` returns ready and both a video and channel request pass.

**Separate Android preview**
- Dedicated check flows for supported content types.
- Local URL-text indicators and QR payload review in preview candidates.
- A unified evidence-report workflow, including separation between new checks.
- SHA-256 fingerprinting to identify the exact file bytes that were hashed.

The Android application is a private/test preview, not a public Google Play release. Exact capabilities vary by APK and branch.

### Important capability boundaries

VIRIFIXO does **not currently provide** a validated AI-generated/deepfake detector, antivirus engine, comprehensive malware scan, verified identity or original-uploader attribution, or official YouTube/Meta/TikTok integration. An experimental local C2PA manifest-integrity reader is present only in the unmerged Android 1.2.3 candidate; signer trust, remote manifest and OCSP checks are disabled.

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

**Version and readiness note (2 January 2027):** The published UI source is labelled 6.0 and the backend source is labelled 5.5. The Render process is live and the latest `/health` recheck returned `ready` (API 5.5). A real video and channel request remains a mandatory pre-demo test. The variable name `YOUTUBE_API_KEY` exists in Render configuration; its value was not inspected. No public Play Store listing exists. Recheck all live services before any external demonstration.

**No affiliation, endorsement, API approval, or existing partnership by OpenAI, Google, YouTube, Meta, TikTok, or any other company is implied.**


### Updated Android evidence note — 2 January 2027

The founder reports that Samsung Galaxy A16 tests on Android 1.2.0 / versionCode 3 are complete for app navigation, report isolation, SafeLink, QR Shield, YouTube and local image/video workflows. A newer Android 1.2.3 / versionCode 6 candidate is maintained in draft PR #154 and remains unmerged. Its latest CI build, [run #1280](https://github.com/ashrafhanfy1988-svg/virifixo/actions/runs/53262235219), passed 107 Node tests and 12 C2PA tests with zero failures, EXIF checks, dependency audit, package/version/size checks and persistent signer verification. APK size is 8,648,262 bytes; SHA-256 is `87faf96f7e47a10baf3e3746e743aedaf498a33c460442a9b8bfc52529a15075`; signer certificate SHA-256 is `01efc3a7426f361c7c1e880d26beb98e22e77f627e4e7c05b792c0834c5823d1`. [C2PA runtime run #49](https://github.com/ashrafhanfy1988-svg/virifixo/actions/runs/53262655977) passed four official fixtures, five asynchronous report-isolation races, and browser UI tests for image, SafeLink, QR decode-only, malware/intrusion states, and Arabic/English presentation.

The report explicitly shows the status of image/video content, AI/deepfake analysis, viruses/malware, link/QR/phishing, hacker/account/device intrusion, and source/publisher checks. QR decoding is not treated as destination verification. No antivirus engine, validated AI/deepfake detector, or device/account intrusion monitor is integrated; these categories remain NOT SCANNED / NOT VERIFIED / NOT CHECKED. The C2PA reader validates local provenance-manifest integrity only; online trust, revocation, and OCSP checks are disabled. Physical-device acceptance of 1.2.3, C2PA on-device behavior, and PDF Save/reopen remain pending. The older 1.2.0 owner-reported tests must not be represented as acceptance of 1.2.3.
