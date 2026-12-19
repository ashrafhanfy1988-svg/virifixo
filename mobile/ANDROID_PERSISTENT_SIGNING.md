# VIRIFIXO Android persistent debug signing

The repository owner has already created and verified a persistent local keystore. **Do not create a replacement key.** The verified alias is `virifixo-debug`; the keystore is a PKCS12 `PrivateKeyEntry`. Keep the file and passwords on the owner's development PC and in a secure backup. Never commit or upload the keystore itself.

Until the four GitHub Actions repository secrets are configured, CI continues to build an ordinary ephemeral-signed debug APK. That APK is for internal inspection only and may not update an existing installation.

## Verify the existing local keystore

On the Windows development PC, the existing file is under the owner's Documents folder at `VIRIFIXO-Signing\virifixo-debug.keystore`. Use the existing file; do not generate another one.

In PowerShell:

```powershell
$keystorePath = Join-Path $env:USERPROFILE "Documents\VIRIFIXO-Signing\virifixo-debug.keystore"
Test-Path -LiteralPath $keystorePath
keytool -list -v -keystore $keystorePath -alias virifixo-debug
```

The owner previously confirmed the certificate SHA-256 fingerprint locally. Recheck it when comparing an APK; do not paste keystore passwords or the Base64 value into chat, issues, pull requests, or logs.

## Provide the existing key to GitHub Actions

Only if/when the owner chooses to enable persistent CI signing, convert the existing keystore to Base64 in PowerShell:

```powershell
$keystorePath = Join-Path $env:USERPROFILE "Documents\VIRIFIXO-Signing\virifixo-debug.keystore"
[Convert]::ToBase64String([IO.File]::ReadAllBytes($keystorePath)) | Set-Clipboard
```

In the VIRIFIXO repository, open **Settings → Secrets and variables → Actions → New repository secret** and add:

- `ANDROID_KEYSTORE_BASE64`: paste the clipboard value.
- `ANDROID_KEYSTORE_PASSWORD`: the existing keystore password.
- `ANDROID_KEY_ALIAS`: `virifixo-debug`.
- `ANDROID_KEY_PASSWORD`: the existing key password.

Never put these values in a commit, issue, pull request, chat message, or workflow log. Do not ask anyone to send the secret values to ChatGPT.

## Current CI signing status — 16 December 2026

The four repository Actions secrets are now present: the latest successful build (run #157) completed the persistent debug signing configuration and produced a signed APK. The APK signer certificate SHA-256 extracted from that artifact is:

`01efc3a7426f361c7c1e880d26beb98e22e77f627e4e7c05b792c0834c5823d1`

A follow-up workflow change adds an automated comparison between the certificate exported from the configured PKCS12 keystore and the certificate embedded in the generated APK. That verification is pending its first completed CI run (#160 at the time of writing). Until it passes, regard the fingerprint as observed in the APK, not yet as independently proven identical to the local keystore. Do not install it over either phone app until the local-keystore and installed-app certificate comparisons are complete.

## Mandatory compatibility gate

Earlier certificate comparison found that none of the inspected APKs matched this persistent local keystore fingerprint. Therefore, a build signed with this key is **not currently proven compatible** with the apps installed on the owner's phone.

Before any update attempt:
1. Obtain the exact candidate APK and record its package ID, version, SHA-256, and signing-certificate SHA-256.
2. Compare its certificate with the installed app certificate for the same package ID.
3. Do not uninstall or overwrite either working app if the fingerprints differ. Uninstalling removes local app data.
4. Prefer a separate test installation/device for acceptance until update compatibility is proven.

A persistent debug key is for internal testing only. It is not a Play Store production signing key and does not authorize a public release.

## Scope

This setup does not deploy anything, change the production API, or affect YouTube's review. Keep Android changes on the isolated draft branch until independently reviewed.


## Latest persistent-signing verification — 19 December 2026

- GitHub Actions run **#50462560980** completed successfully on the pre-playback integration code: https://github.com/ashrafhanfy1988-svg/virifixo/actions/runs/50462560980
- All four repository signing secrets were available. The workflow configured the existing PKCS12 keystore without writing secret material into source files.
- The APK signer SHA-256 and configured keystore alias certificate SHA-256 both matched: `01efc3a7426f361c7c1e880d26beb98e22e77f627e4e7c05b792c0834c5823d1`.
- CI passed 20/20 Node regression tests, EXIF parser tests, Android Gradle debug build, signer comparison, and artifact upload.
- Artifact: `virifixo-android-debug`, ID `17299811240`, ZIP size 4,413,701 bytes, ZIP SHA-256 `9b6c64ba764117c5880889e20c37abcf29f70899b0f42e0c3ec3c6a1409d9bf0`, expires 26 December 2026.
- Extracted APK: 4,786,127 bytes; SHA-256 `7522dd5f469c540b925489bd2c51afcc5ed171a8cde3e822080c5fb6b0c7cae3`.
- This confirms the APK matches the configured CI keystore. It does **not** establish compatibility with the APK currently installed on the owner's Galaxy A16. Earlier inspected installed-app certificate fingerprints differed from this key; do not uninstall or overwrite the working app. Compare the exact installed package's certificate before any update attempt.
- The current preview package ID remains `com.virifixo.mobile.apipreview` with display name `VIRIFIXO API Preview`.
- No physical-device test has been performed. This is an internal debug build, not a Play Store release key.
