# VIRIFIXO Android persistent debug signing

This setup is optional. Until the repository secrets are configured, CI continues to build an ordinary ephemeral-signed debug APK. That APK is for internal inspection only and may not update an APK signed by another key.

## Create one persistent key on the Windows development PC

Run in PowerShell in a private working folder. Do not upload or commit the keystore.

```powershell
keytool -genkeypair -v -keystore virifixo-debug.keystore -alias virifixo-debug -keyalg RSA -keysize 2048 -validity 10000
```

Choose a strong keystore password and key password. Keep the keystore and passwords in a secure backup. Losing this key means future APKs signed with it cannot update installs signed with it.

Convert the keystore to Base64 without printing the binary key:

```powershell
[Convert]::ToBase64String([IO.File]::ReadAllBytes(".\virifixo-debug.keystore")) | Set-Clipboard
```

## Add GitHub Actions repository secrets

In the VIRIFIXO repository, open **Settings → Secrets and variables → Actions → New repository secret** and add:

- `ANDROID_KEYSTORE_BASE64`: paste the clipboard value.
- `ANDROID_KEYSTORE_PASSWORD`: keystore password.
- `ANDROID_KEY_ALIAS`: `virifixo-debug`.
- `ANDROID_KEY_PASSWORD`: key password.

Never put these values in a commit, issue, pull request, chat message, or workflow log.

## Important install compatibility note

The APKs built before persistent signing was configured were signed with the temporary GitHub runner debug key. A newly persistent-signed APK will not update an installed APK unless its signing certificate matches. We must compare the certificate fingerprints first. If they differ, Android requires uninstalling the old app before installing the persistent-key build; this removes the app's local data. Do not uninstall until we explicitly confirm the fingerprint comparison and any needed data backup.

## Scope

This key is for internal debug builds only. It is not a Play Store release-signing key. This setup does not deploy anything, change the production API, or affect YouTube's review.
