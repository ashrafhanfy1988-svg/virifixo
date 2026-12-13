# Architecture Decision — VIRIFIXO Android

Date: 2026-12-13
Status: provisional decision for evaluation; no production implementation or release authorization.

## Decision

Evaluate a Capacitor-based Android application with native Android plugins as the first implementation route.

## Why this is the best starting hypothesis

The current product already has a substantial browser implementation:
- responsive bilingual HTML/CSS UI;
- local image selection and preview;
- EXIF reading in the browser;
- video preview and five-frame extraction using browser media APIs;
- an HTTPS client for the existing VIRIFIXO YouTube verification API.

A hybrid application can reuse and progressively modularize these capabilities while adding native Android functions for:
- Android document picker and content URI access;
- secure token storage backed by Android Keystore;
- native share sheet for permitted local reports;
- Google Play Billing integration and lifecycle handling;
- Android lifecycle, back navigation, and permission behavior.

## Non-negotiable implementation constraints

- Bundle the app UI and assets locally; the app must not simply open the public GitHub Pages site.
- Do not rely on a remote website as the only application experience.
- Implement meaningful native integrations and test them on physical devices.
- Keep local media processing on-device in the first release.
- Never embed the YouTube API key, billing service credentials, or other server secrets in the APK/AAB.
- Keep YouTube verification behind the existing VIRIFIXO HTTPS API.
- No subscription access based on client-side flags; the backend must verify purchases.
- Do not add a media upload pathway without a new privacy design and explicit review.

## Risks to validate before committing

1. Confirm Capacitor and selected plugin versions support the target Android SDK and current Play requirements.
2. Verify the selected video frame extraction approach works across common Android codecs and large files without excessive memory use.
3. Verify EXIF library behavior with Android content URIs and orientation/location fields.
4. Ensure the native billing plugin supports purchase updates, pending transactions, restore/manage flows, and server-side purchase-token verification.
5. Validate Arabic/RTL, accessibility, offline operation, and low-end devices.
6. Check the final app offers enough native/mobile utility to satisfy Play's quality and functionality expectations; a thin website wrapper is not acceptable.

## Decision gate

Proceed from this architecture hypothesis to an actual Android project only after:
- the above compatibility checks are documented;
- a minimal offline prototype passes local device tests;
- any required new dependency or service costs are identified;
- the project owner approves any production API, billing, spending, or publication action.

This decision does not authorize a public release, paid service, Play Console submission, or changes to the existing website/API.
