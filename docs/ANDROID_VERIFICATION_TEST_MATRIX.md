# VIRIFIXO Verification Test Matrix
Date: 2026-12-15
Status: Working test record — not a release certification.

## Evidence rules
- **PASS (user-observed):** the user explicitly ran the test and reported the observed result in the conversation.
- **PASS (deployment record):** the hosting provider reports the deployment completed; this does not prove every client flow works.
- **PENDING:** not yet executed or not yet evidenced.
- **FAIL:** reproducible failure with steps and evidence recorded.
- Never promote a pending test to PASS based on source inspection alone.

## Confirmed observations

| ID | Area | Test | Result | Evidence / limitation |
|---|---|---|---|---|
| AND-001 | Android app | Install/open the VIRIFIXO API Preview app and reach the app UI | PASS (user-observed) | User reported the app opened after installation troubleshooting. This is not a Play Store release test. |
| AND-002 | Android app | Play a selected video in the app | PASS (user-observed) | User reported that the video played. |
| YT-001 | YouTube video | Submit a public YouTube video and display returned metadata | PASS (user-observed) | User confirmed type, title, channel, channel ID, video ID, views, likes, comments, duration, publish date, and source were displayed. |
| API-001 | Hosting | Deploy Capacitor HTTPS localhost CORS support to Render service virifixo-1 | PASS (deployment record) | Render deploy dep-dcfttam7bikc73av91s0 is Live, commit f265bef3d97ad2218ec3fae7ac61d86d0aff8fbe. Deployment status is not a substitute for an end-to-end device test. |
| AND-003 | Android/API | Repeat YouTube video lookup on the installed connected Android app | PASS (user-observed, 2026-12-14) | Owner reported a successful live lookup on Samsung Galaxy A16 / Android 16: video type, title, channel, channel ID, video ID, views, likes, comments, duration, publication date, and source were displayed. The separate Play YouTube Video action also opened and played the video. Exact installed APK hash/build was not captured; this is owner-reported manual evidence, not independently reproduced. |

## Pending end-to-end tests

| ID | Area | Test | Expected observation |
|---|---|---|---|
| YT-002 | YouTube channel | Check a public channel using /@handle | Channel title, channel ID, public statistics and source note render correctly. |
| YT-003 | YouTube channel | Check a channel using /channel/UC... | Same result as above for a channel-ID URL. |
| YT-004 | URL validation | Try malformed, unsupported, non-HTTPS and non-YouTube URLs | Clear validation error; no false success. |
| IMG-001 | Local image | Select a supported image | Preview appears; original file remains local to the device/browser. |
| IMG-002 | EXIF | Inspect an image containing EXIF metadata | Available fields are shown accurately; absent fields are reported as unavailable, not inferred. |
| IMG-003 | EXIF | Inspect an image with no EXIF metadata | Clear message that metadata is absent/unavailable; no authenticity claim. |
| VID-001 | Local video | Select and play a supported local video | Preview plays and does not require uploading the file. |
| VID-002 | Frame extraction | Extract the five configured sample frames | Each frame appears with its actual sample time; failures are reported rather than silently omitted. |
| AND-004 | Android | Repeat channel lookup and local image/video checks on Android | Each flow completes or reports a specific limitation. |
| AND-005 | Android | Test back navigation, rotate/resize, keyboard, and repeated submissions | No stuck loading state, lost result, or unusable layout. |
| API-002 | API errors | Test missing/invalid URL, unknown video/channel, quota/network error paths where safely reproducible | Correct HTTP/error message; no secrets exposed. |

## YouTube data transparency requirements
1. Identify the source as YouTube Data API v3 and describe returned values as public platform metadata at the time of the request.
2. Explain that platform metadata and engagement indicators do not prove the authenticity of a video, channel, identity, origin, or publication history.
3. A missing field (for example, hidden likes/comments/subscriber counts) is unavailable data, not evidence of manipulation.
4. Keep independent local media analysis distinct from YouTube-supplied metadata.
5. Do not describe roadmap or proposed detection capabilities as currently operational until tested and evidenced.

## Test execution record template
For every new test, record:
- Test ID:
- Date/time and timezone:
- App build/version:
- Device and Android version:
- Input type (do not store private media or sensitive URLs):
- Steps:
- Expected result:
- Actual result:
- Status (PASS / FAIL / PENDING):
- Evidence reference (screenshot/log/commit), with secrets and personal data removed:
- Follow-up issue:

## Release boundary
This file is documentation on a development branch. Do not merge to main, change the public site, or trigger a production release without the user's review and approval.

## Static source-review finding (not an executed test)

| ID | Finding | Evidence | Required follow-up |
|---|---|---|---|
| SRC-001 | The public-page input allowlist previously included `youtube-nocookie.com`, while the API parser rejected that host. | Compared `public/index.html` URL validation with `server.js` on 2026-12-14. | Draft PR #32 removes `youtube-nocookie.com` from the input allowlist to align with the API. The correction is branch-only and still needs regression tests/review; the separate privacy-enhanced player embed must remain functional. |


## Additional source-review findings (not executed tests)

| ID | Finding | Evidence | Required follow-up |
|---|---|---|---|
| SRC-002 | The Android/browser frontend request timeout on main is 25 seconds, which may be shorter than a Render Free cold start. | `public/index.html` uses `AbortSignal.timeout(25000)`; reviewed 2026-12-14. | Draft PR #33 proposes 120 seconds. Verify on an actual Android device after review/merge; this is a tolerance improvement, not a guarantee of faster service. |
| SRC-003 | The repository currently has no dedicated automated test script in `package.json`; it only defines the start command. | `package.json` reviewed 2026-12-14. | Add automated parser/API regression tests before treating URL validation as fully verified. |
| SRC-004 | The frontend explicitly describes selected image/video processing as local and not uploaded by this page. | Public page copy and local object-URL processing reviewed 2026-12-14. | Confirm with network inspection during Android/browser testing; do not generalize this claim to other future app components without checking their network behavior. |

## Development review links
- PR #31 — test matrix documentation: https://github.com/ashrafhanfy1988-svg/virifixo/pull/31
- PR #32 — align frontend and API YouTube host allowlists: https://github.com/ashrafhanfy1988-svg/virifixo/pull/32
- PR #33 — increase browser timeout for Render cold starts: https://github.com/ashrafhanfy1988-svg/virifixo/pull/33


## CyberShield security acceptance tests (pending)

These are planned acceptance checks, not claims that the security features are already released or certified. QR Shield and SafeLink remain separate development workstreams until a shared integration build passes.

| ID | Area | Test | Expected observation | Status |
|---|---|---|---|---|
| CSH-001 | SafeLink | Review ordinary HTTPS URLs, malformed URLs, deceptive/lookalike hosts, credentials in URLs, and unsupported schemes | Structural warnings are accurate; no destination is opened or fetched | PENDING |
| CSH-002 | SafeLink / QR Shield | Compare local/private IPv4, IPv6, mapped IPv4, shorthand numeric IPv4, and special-use/reserved ranges on one shared integration commit | Both modules return the same documented classification for every agreed test vector | PENDING — separate PR test runs are not integrated proof |
| CSH-003 | QR Shield | Decode a QR image containing a normal URL, a private-network URL, and a text-only payload | Payload is shown for user review; no automatic navigation, DNS lookup, or network request occurs | PENDING |
| CSH-004 | QR Shield | Inspect QR results containing Wi-Fi credentials or URL-embedded credentials | Secrets are not echoed into logs, analytics, or unrelated UI; sensitive values are masked where displayed | PENDING |
| CSH-005 | Browser security | Use real-browser automation and the Network panel while scanning QR codes and analyzing local media | No unexpected navigation, DNS/reputation lookup, or upload of local image/video/QR bytes | PENDING — VM smoke test is not browser-level proof |
| CSH-006 | Error handling | Feed malformed, oversized, and unsupported QR/image inputs | Safe bounded error; no crash, unbounded memory use, or sensitive stack trace | PENDING |
| CSH-007 | Android privacy | Review app permissions and repeat local-media/QR flows on a physical Android device | Only necessary permissions are requested; local processing remains local unless a future feature clearly obtains informed consent | PENDING |
| CSH-008 | Malware/reputation | Evaluate any future reputation or file-scanning provider before integration | Provider coverage, false positives, retention, region, licensing, cost, and explicit file-upload consent are documented and approved first | BLOCKED — no provider selected or authorized |

### Security capability wording
- SafeLink is a preliminary structural URL review, not a malware scan or guarantee that a destination is safe.
- QR Shield reviews decoded QR payloads; it does not certify the destination or detect every phishing page.
- Current prototypes do not provide antivirus, spyware detection/removal, comprehensive device scanning, or prevention of all hacking attempts.
- Any future cloud file scan must be an explicit opt-in, disclose what is uploaded and to whom, and be separately reviewed for privacy, cost, and security.
- Passing automated tests is not a penetration-test report or security certification.
