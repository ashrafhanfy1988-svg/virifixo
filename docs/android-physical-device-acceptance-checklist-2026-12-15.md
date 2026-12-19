# VIRIFIXO Android physical-device acceptance checklist

Date: 2026-12-15

## Purpose and safety boundary

This checklist is for a controlled, owner-supervised acceptance pass on a Samsung Galaxy A16 (Android 16, as previously reported). It does not authorize a public release, Play Store submission, production deployment, merge to `main`, or changes to the YouTube API review environment.

Use only a build whose source branch, workflow run, artifact name, package ID, and SHA-256 have been recorded. Do not disable Play Protect, enable unknown-source installation, use ADB, or weaken Android security settings to make a test pass.

## Build identity record

Before installation, record:

- Source branch and exact commit SHA.
- GitHub Actions workflow run URL and result.
- Artifact ZIP name and SHA-256.
- APK package ID, version name/code, and APK SHA-256.
- Whether this is the local-first prototype or the API Preview app. They are separate tracks and must not be confused.

## Test matrix

| Area | Test | Expected result | Evidence |
|---|---|---|---|
| Install | Install using the approved distribution path | Android's normal confirmation and protection remain enabled; no security bypass is requested | Screenshot and build identity |
| First launch | Open app after install and after force-close/relaunch | No crash; clear first-run guidance; correct app identity | Screenshot/video |
| Language | Switch English ↔ Arabic on every screen | Labels, direction, and status messages remain readable; no clipped controls | Screenshots |
| YouTube URL | Submit a valid public video URL in the API Preview build | Server response displays expected public metadata; API key is never present in client | Redacted result and exact APK hash |
| YouTube channel | Submit a supported public channel URL | Correct channel response or a clear, safe validation error | Redacted result |
| Playback | Use the separate explicit playback action | Player opens only after user action; no claim that metadata proves authenticity | Short recording |
| Offline | Repeat URL check with network disabled | Clear network-unavailable state; no stale success presented as a new result | Recording |
| Image | Select and analyze a supported JPEG | Preview and supported EXIF fields are shown; metadata is described as indicative only | Screenshot |
| Video | Select a supported short video | Five sample frames appear; playback position is restored; unsupported codecs fail gracefully | Screenshot/video |
| Resource limits | Try empty, unsupported, oversized, excessive-dimension, and over-duration media test fixtures | Inputs outside declared limits are rejected before expensive processing | Test fixture IDs and result |
| Privacy | Capture device network activity while selecting and analyzing local media | No media bytes, frame data, or EXIF payload are sent to any server | HAR/packet evidence with secrets removed |
| Permissions | Review Android app permissions | Only permissions required for the tested features are requested; explain each one | Permission screen |
| Lifecycle | Background/foreground, rotate if supported, rapidly change selection, then return | No crash, stale preview, stuck progress, or leaked object URL | Recording |
| Plans | Open Plans tab | Clearly states that account, subscriptions, and purchases are not available in prototype | Screenshot |

## Important track distinction

- The local-first Android shell currently validates YouTube URL format only; it does not make a live YouTube API request.
- The separate API Preview track is the candidate for live public metadata checks through the existing server. A successful test in one track must not be attributed to the other.
- SafeLink and QR Shield exist as separately reviewed draft work. Their existence in separate PRs does not mean they are integrated into either Android app screen.
- The Android Plans tab is a prototype disclosure only. No sign-in, subscription, billing, or payment flow is implemented.
- A debug APK is not a release-signed Play Store artifact.

## Acceptance decision

Mark each test PASS, FAIL, or NOT TESTED. Do not convert NOT TESTED into PASS. A device acceptance claim requires the exact build identity plus repeatable evidence for the relevant test. Network inspection is required before making a strong claim that selected local media never leaves the device.

## Release blockers

Do not publish until all relevant device tests are complete, release signing and dependency/security review are independently checked, privacy disclosures are reconciled with actual runtime behavior, accessibility is reviewed, and the owner separately approves the release route and any associated cost.
