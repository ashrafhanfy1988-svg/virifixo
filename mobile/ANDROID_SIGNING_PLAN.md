# Android signing and update-safety plan

Status: planning only. The current CI output is a debug APK and is not a release artifact.

## Verified preview identity

- Capacitor application ID: `com.virifixo.mobile.apipreview`
- Display name: `VIRIFIXO API Preview`
- Current CI output: `app-debug.apk`, signed with the ephemeral Android debug key.
- The debug certificate is not a stable release identity. A later CI run may use a different debug key, so Android may reject it as an in-place update.
- Keep this preview application ID separate from any future public Google Play package until the owner explicitly approves the product identity.

## Required before repeatable device updates

1. Decide whether the preview app should remain a separate install from the other VIRIFIXO app. Do not silently change the application ID.
2. Create one dedicated upload/signing key on a trusted local machine. Do not generate it in a public CI job.
3. Keep the keystore and its passwords in an encrypted offline backup controlled by the project owner.
4. Add the keystore as a protected GitHub Actions secret (base64-encoded keystore), plus separate password and alias secrets. Never commit the keystore, passwords, private key, or signing properties.
5. Add a dedicated signed-preview workflow that runs only on manual dispatch or a protected release branch. It must fail closed if any required secret is missing.
6. Before installing an update, compare the candidate APK's package ID and signing-certificate SHA-256 with the app already installed on the device. Install only when both match.
7. Preserve the signing key for the entire lifetime of that package. Losing or replacing it can prevent updates and may require users to uninstall and lose local app data.

## Suggested GitHub Actions secret names

- `ANDROID_PREVIEW_KEYSTORE_BASE64`
- `ANDROID_PREVIEW_KEYSTORE_PASSWORD`
- `ANDROID_PREVIEW_KEY_ALIAS`
- `ANDROID_PREVIEW_KEY_PASSWORD`

These are names only; no secrets have been created or stored by this change.

## Release gates

- [ ] Owner confirms the preview package identity.
- [ ] Owner creates and securely backs up the signing key locally.
- [ ] Secrets are added directly in GitHub repository settings by the owner; do not paste them into chat or source code.
- [ ] Signed workflow is added and reviewed on an isolated branch.
- [ ] CI verifies package ID, signature, and artifact checksum.
- [ ] Physical-device update test succeeds on the Samsung Galaxy A16 without uninstalling the currently installed app.
- [ ] Only after separate approval: consider a production package, Google Play signing, billing, privacy disclosures, and release.

## Current product limitations that remain

- SafeLink's API endpoint is not present in the current production backend; do not describe server-side SafeLink analysis as live.
- QR image decoding depends on Android WebView BarcodeDetector support and fails closed when unavailable.
- SafeLink/QR Shield are limited warning tools, not antivirus or proof that a URL is safe.
- No subscription, payment, account, or Google Play Billing flow is implemented.

## Scope protection

This document is on an isolated Android development branch. It does not authorize merging to `main`, changing the public website, deploying backend changes, changing Render/Cloudflare production, or affecting the YouTube API review.
