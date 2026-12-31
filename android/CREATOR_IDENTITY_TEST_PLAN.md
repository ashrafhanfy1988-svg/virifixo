# Creator Identity & Anti-Impersonation — Test Plan

**Target:** `mobile/www/index.html` Creator Identity screen  
**Status:** Publisher-accountability prototype fields and report integration implemented on the feature branch. Automated source/privacy tests updated; CI and interactive browser/device tests are pending. No independent Facebook/WhatsApp lookup or identity verification is implemented.  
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
3. Submit a public account name, platform, profile URL, image URL, exact post URL, publication date and evidence context with consent; confirm each is labeled user-provided and unverified.\n4. Confirm malformed/non-HTTPS profile, image and post URLs are rejected.
4. Submit a malformed YouTube URL; confirm a validation error.
5. Submit a non-Facebook URL in the Facebook field; confirm a validation error.
6. Submit an unsupported WhatsApp URL; confirm a validation error.
7. Submit malformed phone and email values; confirm validation errors.
8. Submit only optional contact fields with no YouTube URL; confirm this is allowed when consent is checked.
9. Open the combined report; confirm creator details appear in their own section and no ownership-verification claim is made.
11. Switch to Arabic; verify the screen and report remain usable and readable in RTL.
12. Reload/exit the app; confirm the prototype does not persist or upload contact entries.
13. Test on a physical Android device after a debug APK is built; verify keyboard behavior, scrolling, accessibility labels, and screen navigation.

## Security/privacy checks — pending
- Confirm no fetch, XHR, WebSocket, or external script is invoked by the Creator form.
- Confirm no contact data is written to local storage, cookies, analytics, or logs.
- Confirm external links are not automatically opened.
- Confirm a blank phone field remains blank; no phone lookup or inference occurs.
- Confirm matching names/profile pictures never create a verified identity result.

## Acceptance gate
Do not describe the feature as live identity verification or impersonation detection until authorized data sources, owner-verification flow, evidence provenance, and false-positive testing are implemented and documented. The current UI is a user-entered public-contact organizer only.

## Automated regression coverage added
- Added `test/creator-identity-mobile.test.js` with seven Node.js assertions covering public publisher name/platform/profile/image/post/date/evidence fields, consent gating, accepted public-link/contact formats, user-provided/unverified labeling, explicit non-attribution language, absence of network/navigation calls in the Creator submit handler, report inclusion, navigation, and Arabic labels.
- Added the new test file to `.github/workflows/android-debug.yml` alongside the existing SafeLink and QR Shield test suite.
- The current workflow is configured for manual dispatch or pushes to `android/google-play-prep`; this feature branch push does not automatically trigger it. The tests must run in CI before treating them as passed.
