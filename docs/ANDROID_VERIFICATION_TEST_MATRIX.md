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
