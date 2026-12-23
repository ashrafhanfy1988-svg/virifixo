# Creator Identity & Anti-Impersonation — Test Plan

**Target:** `mobile/www/index.html` Creator Identity screen  
**Status:** Test plan authored; static JavaScript syntax check passed. Seven automated source/privacy assertions have been added to the Android debug workflow but have not yet run on this feature branch. Interactive browser/device tests are pending.  
**Release:** Internal prototype only.

## Static checks completed
- Creator screen markup exists.
- Navigation entries point to the creator screen.
- Creator state is included in the combined report.
- The combined report count includes five sections.
- The creator form handler contains no network request.
- Inline JavaScript parses successfully with a JavaScript syntax check.

## Manual functional tests — pending
1. Open Creator from Home and from bottom navigation; confirm the screen is reachable.
2. Submit without consent; confirm the form refuses to add details.
3. Submit a valid YouTube URL and one public contact URL with consent; confirm all are labeled user-provided and unverified.
4. Submit a malformed YouTube URL; confirm a validation error.
5. Submit a non-Facebook URL in the Facebook field; confirm a validation error.
6. Submit an unsupported WhatsApp URL; confirm a validation error.
7. Submit malformed phone and email values; confirm validation errors.
8. Submit only optional contact fields with no YouTube URL; confirm this is allowed when consent is checked.
9. Open the combined report; confirm creator details appear in their own section and no ownership-verification claim is made.
10. Switch to Arabic; verify the screen and report remain usable and readable in RTL.
11. Reload/exit the app; confirm the prototype does not persist or upload contact entries.
12. Test on a physical Android device after a debug APK is built; verify keyboard behavior, scrolling, accessibility labels, and screen navigation.

## Security/privacy checks — pending
- Confirm no fetch, XHR, WebSocket, or external script is invoked by the Creator form.
- Confirm no contact data is written to local storage, cookies, analytics, or logs.
- Confirm external links are not automatically opened.
- Confirm a blank phone field remains blank; no phone lookup or inference occurs.
- Confirm matching names/profile pictures never create a verified identity result.

## Acceptance gate
Do not describe the feature as live identity verification or impersonation detection until authorized data sources, owner-verification flow, evidence provenance, and false-positive testing are implemented and documented. The current UI is a user-entered public-contact organizer only.

## Automated regression coverage added
- Added `test/creator-identity-mobile.test.js` with seven Node.js assertions covering required fields, consent gating, accepted public-link/contact formats, user-provided/unverified labeling, absence of network/navigation calls in the Creator submit handler, report inclusion, navigation, and Arabic labels.
- Added the new test file to `.github/workflows/android-debug.yml` alongside the existing SafeLink and QR Shield test suite.
- The current workflow is configured for manual dispatch or pushes to `android/google-play-prep`; this feature branch push does not automatically trigger it. The tests must run in CI before treating them as passed.
