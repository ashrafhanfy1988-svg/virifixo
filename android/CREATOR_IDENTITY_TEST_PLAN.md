# Publisher Accountability — Test Plan

**Target:** `mobile/www/index.html` Creator screen and combined report  
**Status:** Prototype implementation on the feature branch. Source-level regression tests have been repaired and expanded. CI, browser interaction, and physical Android tests remain pending. No automatic Facebook/WhatsApp lookup, IP collection, private-number discovery, or independent account verification is implemented.  
**Release:** Internal prototype only.

## Implemented prototype behavior
- Records a public account/page display name, platform, profile URL, public avatar URL, exact public post/video URL, displayed publication date, and user-supplied public context.
- Allows an optional publicly listed business phone and business location.
- Records the source details as user-provided and not independently verified.
- Includes the submitted details in a separate publisher-accountability section of the combined report.
- Requires explicit confirmation that contact details are publicly published or owner-authorized.
- Rejects non-HTTPS profile, avatar, and post URLs and validates supported Facebook, WhatsApp Business, YouTube, phone, and email formats.
- Does not perform network lookups, open submitted URLs, discover private contact details, or infer a person's current location.
- Labels the public business location as user-provided and explicitly states that current physical presence is not verified.

## Manual functional tests — pending
1. Open Creator from Home and bottom navigation.
2. Submit without consent; confirm the form refuses to add details.
3. Submit a public account name, platform, profile URL, avatar URL, exact post URL, publication date, evidence context, and consent; confirm each is labeled user-provided/unverified.
4. Submit a publicly listed business phone and location; confirm both appear in the report with verification limitations.
5. Confirm malformed/non-HTTPS profile, image, and post URLs are rejected.
6. Submit malformed YouTube, Facebook, WhatsApp, phone, and email values; confirm validation errors.
7. Submit only optional public contact fields with consent; confirm this is allowed.
8. Open the combined report; confirm publisher details appear in their own section and no ownership-verification claim is made.
9. Switch to Arabic; verify the screen and report remain usable and readable in RTL.
10. Reload/exit the app; confirm the prototype does not persist or upload contact entries.
11. Test on a physical Android device after a debug APK is built; verify keyboard behavior, scrolling, accessibility labels, and navigation.

## Security/privacy checks — pending
- Confirm no fetch, XHR, WebSocket, or external navigation is invoked by the Creator form.
- Confirm no contact data is written to local storage, cookies, analytics, or logs.
- Confirm external links are not automatically opened.
- Confirm a blank phone field remains blank; no phone lookup or inference occurs.
- Confirm a business address is included only when publicly listed or owner-authorized.
- Confirm matching names/profile pictures never create a verified identity result.
- Confirm no IP address, cell-tower identifier, private phone number, or precise location is collected from a third party.

## Acceptance gate
Do not describe the feature as live identity verification, publisher identification, or impersonation detection until authorized data sources, an owner-verification flow, evidence provenance, and false-positive testing are implemented and documented. The current UI is a user-entered public-account and public-business-contact organizer only.

## Automated regression coverage
- `test/creator-identity-mobile.test.js` covers public publisher/account fields, public business phone/location, consent gating, accepted public-link/contact formats, user-provided/unverified labeling, non-attribution language, absence of network/navigation calls in the Creator submit handler, report inclusion, navigation, and Arabic labels.
- The Android debug workflow references this test file alongside the SafeLink, QR Shield, report-status, SHA-256, and EXIF tests.
- The workflow is configured for manual dispatch or pushes/pull requests targeting `android/google-play-prep`; changes to this feature branch do not automatically trigger it. CI must run successfully before tests are described as passed.
