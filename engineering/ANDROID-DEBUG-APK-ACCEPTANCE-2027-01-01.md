# Android Debug APK Build Acceptance — 2027-01-01

## Workflow
- Run: https://github.com/ashrafhanfy1988-svg/virifixo/actions/runs/53162606483
- Branch: `spike/local-security-engines-2027-01-01`
- Commit: `c10a39b4744534d3f00a882930312a3b9afe24be`
- Result: SUCCESS; all workflow steps completed.

## Package identity
- Application label: VIRIFIXO
- Application ID: `com.virifixo.mobile.safetytest`
- Version name: `1.2.3`
- Version code: `6`

## Size and checksum
- APK size: 4,895,415 bytes (about 4.67 MiB).
- APK SHA-256: `8552e56f9c7b0b8a1fe695ad69e542a5f2715ab10264836b027bc83825ca9f34`.
- Compact-build budget: 8,388,608 bytes.
- Result: under budget by 3,493,193 bytes.

## Signing
- V2 signer certificate SHA-256: `01efc3a7426f361c7c1e880d26beb98e22e77f627e4e7c05b792c0834c5823d1`.
- CI independently exported the configured keystore alias certificate and compared it with the APK signer certificate; exact match passed.

## Artifact
- GitHub Actions artifact: `virifixo-android-debug`.
- Artifact ID: 18411720150.
- ZIP size: 4,522,470 bytes.
- ZIP SHA-256: `17d6eb73ccd13b13f99889904fe5643f892c09ecf1daebf611dd154cc1813d14`.
- ZIP contains `app-debug.apk`; downloaded and extracted for independent SHA-256 verification. Extracted APK SHA-256 matches the checksum printed by CI.

## Scope and limitations
This is a successful CI build and signing/identity/size acceptance result. It is not a physical-device installation or runtime acceptance of this exact 1.2.3 build. The previously user-confirmed 1.2.0 device test does not transfer to 1.2.3. Do not describe 1.2.3 as device-tested until installed and tested on the Samsung Galaxy A16 Android 16.

No merge to main, production deployment, YouTube API/configuration change, or company outreach occurred.
