# VIRIFIXO — Buyer Hands-On Demo Runbook

**Target duration:** 15 minutes  
**Purpose:** Let a technical reviewer open the current product and independently exercise its implemented workflows.  
**Use:** Public demo and synthetic/non-sensitive media only.

## Before the session

- Open the canonical demo: https://ashrafhanfy1988-svg.github.io/virifixo/public/ (the repository root README still points to an older 5.5 page).
- Confirm the page loads and note the displayed version.
- Open https://virifixo-1.onrender.com/health in a separate tab. Record the response and time. **Latest gate (2 January 2027): the endpoint initially returned HTTP 503, then later returned `ok: true` and `status: ready`. Before the buyer session, repeat health and complete both video and channel requests; do not claim the YouTube workflow passed based on health alone.**
- Prepare one public YouTube video URL and one public channel URL.
- Prepare a JPEG that contains EXIF metadata and a short supported video file. Use media you own or are authorized to test.
- Do not use private customer media, personal credentials, access tokens, or sensitive QR payloads.

## Live evaluation

**Current status:** The Render API health endpoint recovered to `ready` later on 2 January 2027. The live video/channel API requests have not yet been re-run in this review; health readiness alone does not prove the full workflow. Use this runbook for preparation, but do not claim a successful live YouTube demo until both requests pass. Local-only media workflows may be evaluated separately, subject to a fresh browser/device check.

### 1. Product and scope (1 minute)

Explain that VIRIFIXO is an independent verification aid. Its current public workflow retrieves public YouTube metadata and inspects selected media locally. Metadata and file properties are supporting indicators, not proof of authenticity.

### 2. YouTube video check (3 minutes)

1. Open the YouTube workspace.
2. Select **Video**.
3. Paste a public video URL such as `https://www.youtube.com/watch?v=dQw4w9WgXcQ`.
4. Start the check.
5. Inspect the returned video ID, title, channel, statistics, duration, publication date, and source attribution.
6. If desired, use the separate playback action to open the YouTube embedded player.

Record whether the API returned a successful response, the response time, and any fields unavailable from YouTube.

### 3. YouTube channel check (2 minutes)

1. Select **Channel**.
2. Paste a public channel URL, for example `https://www.youtube.com/@YouTube`.
3. Start the check.
4. Inspect channel title/ID and the public statistics returned by the API.
5. Note that some statistics may be hidden or unavailable.

### 4. Local image and EXIF inspection (2 minutes)

1. Select a JPEG you are authorized to use.
2. Preview it.
3. Start the image analysis.
4. Inspect the fields actually present, such as camera make/model, capture time, software, or GPS metadata.
5. Explain that metadata can be absent, edited, stripped, or misleading; its presence does not authenticate an image.
6. If the buyer asks for proof that the file never leaves the device, capture the browser Network panel during this test. Source inspection alone is not a complete live network verification.

### 5. Local video preview (2 minutes)

1. Select a short supported video.
2. Preview it locally.
3. Confirm no automatic frame extraction or frame thumbnails are generated.
4. Confirm the report does not imply frame analysis or AI detection.
5. Note codec, duration, and device-memory limitations.

### 6. Android preview (3 minutes, if the exact build is available)

Use only the exact APK whose SHA-256 and signing identity have been recorded. The founder reports the installed 1.2.0 / Code 3 build passed the listed Galaxy A16 checks. The newer 1.2.3 / Code 6 candidate is not yet device-accepted; do not install it over the working build until the installed-app signer comparison is complete and the founder approves. On the Samsung Galaxy A16:
- launch the app and confirm the displayed app name/version;
- repeat one video check and one channel check;
- test the separate playback action;
- switch Arabic/English;
- test local JPEG EXIF and local video preview (no frame extraction);
- test offline behavior and permission prompts;
- test SafeLink with `https://example.com` and a synthetic suspicious-looking URL;
- test QR text with a benign URL and a synthetic Wi-Fi/contact payload;
- test QR image decoding only if the WebView reports support.

If QR image decoding is unsupported, record **NOT SUPPORTED** rather than treating it as a failed security check. Pasted QR text remains the fallback.

### 7. Source and test evidence (2 minutes)

Open the source repository and the draft backend hardening PR:
- https://github.com/ashrafhanfy1988-svg/virifixo
- https://github.com/ashrafhanfy1988-svg/virifixo/pull/154

Explain which code is on `main`, which code is in a draft PR, and which features are proposals. Do not ask the reviewer to treat an unmerged PR as production behavior.

## Required evidence record

For each session, record:
- date/time (UTC);
- browser/device and OS version;
- public demo URL and observed frontend/API versions;
- exact test inputs (redact any sensitive values);
- outcome and response time;
- APK filename, package ID, SHA-256, and signing certificate if Android was tested;
- PASS / FAIL / NOT TESTED for each step;
- screenshots or logs only when they contain no API keys, tokens, personal data, or private media.

## Stop conditions

Stop and document the limitation if:
- API health is not ready or YouTube quota is exhausted;
- the demo response differs from the documented fields;
- selected media appears in a network request;
- a QR/URL tool attempts to open a destination automatically;
- the APK signature does not match the installed app and Android proposes uninstalling it;
- the test requires a production deployment, paid service, new credential, or change to YouTube review configuration.

Never uninstall an existing working app to force an update until the signing certificate comparison and data-preservation decision are complete.


## Legal and version notes

- The public demo's privacy page is public/privacy-policy.html; its current policy describes in-memory YouTube response processing, page reload/close clearing, and a maximum 30-day display period for an open report.
- The public Terms page contains a general-template disclaimer and requires legal review before a transaction or commercial launch.
- The published UI source is labelled version 6.0; the backend source is labelled 5.5. State both versions explicitly and verify the deployed build. On 2 January 2027, the primary API health endpoint later recovered to `ready` (HTTP 200); no actual video/channel request was made in this recheck. The Render variable name `YOUTUBE_API_KEY` exists, but its value was not inspected. The founder reports Galaxy A16 tests on 1.2.0 / Code 3 complete. Android 1.2.3 / Code 6 passed CI and signer verification, but remains a draft candidate pending device acceptance, C2PA on-device review, and PDF save/reopen.


## Android candidate version boundary — 2 January 2027

- The founder reports the installed Samsung Galaxy A16 build **1.2.0 / versionCode 3** has passed the listed device checks: app navigation, report isolation, SafeLink, QR Shield, YouTube and local image/video workflows. Record this as founder-reported acceptance for 1.2.0 only.
- The current Android **1.2.3 / versionCode 6** candidate is in draft PR #154, not merged. [CI run #1280](https://github.com/ashrafhanfy1988-svg/virifixo/actions/runs/53262235219) passed 107 Node tests and 12 C2PA tests with zero failures. APK SHA-256: `87faf96f7e47a10baf3e3746e743aedaf498a33c460442a9b8bfc52529a15075`; signer certificate SHA-256: `01efc3a7426f361c7c1e880d26beb98e22e77f627e4e7c05b792c0834c5823d1`.
- [C2PA runtime run #49](https://github.com/ashrafhanfy1988-svg/virifixo/actions/runs/53262655977) passed four official fixtures and browser tests for image, SafeLink, QR decode-only, malware/intrusion report statuses, Arabic/English rendering, and asynchronous report isolation.
- The report does not claim that a file or destination is virus-free. SafeLink and QR Shield are local heuristic checks, not antivirus or destination reputation lookups. QR decoding alone does not check its destination. No AI/deepfake detector or device/account intrusion monitor is integrated.
- Do not claim physical-device acceptance for 1.2.3. Install it only as an update to the existing package after verifying the exact signer. PDF Save as PDF, reopening the saved file, C2PA on-device behavior, Arabic/English visual review, pagination, and performance remain open.
