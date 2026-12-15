# VIRIFIXO easy mobile installation

## Goal
Offer an installable Progressive Web App (PWA) so Android users can add VIRIFIXO from a secure browser without downloading an APK, enabling unknown sources, disabling Play Protect, using ADB, or modifying the phone.

## Included
- A web app manifest with a stable app ID, standalone display mode, scoped start URL, and app icon declarations.
- A bilingual installation panel in the public page.
- A user-initiated install button when the browser exposes `beforeinstallprompt`.
- Plain instructions for browsers that expose only their own Install app / Add to Home screen menu.
- Installed-state detection and an accessible status message.

## Security and privacy boundaries
- No APK sideloading or device-security bypass.
- No automatic installation; the user must accept the browser's own installation prompt.
- No service worker or offline cache is added in this change. This avoids caching verification pages or API responses while YouTube API review is in progress.
- YouTube verification requests, Render API behavior, and local media processing are unchanged.
- No production deployment, DNS change, API change, or paid service is part of this pull request.

## Automated checks

Run the focused static regression tests from the repository root with:

```sh
node --test test/pwa-install.test.js
```

These checks validate manifest structure, declared icon files, page wiring, and the explicit user-gesture install flow. They do not replace browser/device installation tests.

## Deployment requirements
- The PWA must be served over HTTPS.
- The manifest and icon files must be reachable at the same origin and within the declared scope.
- After a reviewed and approved deployment, validate installation from Chrome and Samsung Internet on Android, plus desktop Chromium.
- Browser installation UI differs by browser and device. Where the browser does not provide an in-page prompt, users use its Install app / Add to Home screen menu.

## Important limitation
A PWA installation creates an app-like launcher entry; it is not the same as a Google Play listing. Google Play distribution remains a separate release track requiring a signed Android App Bundle, store listing, policy review, and Play Console setup.
