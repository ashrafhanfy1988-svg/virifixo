# VIRIFIXO Android — isolated integration candidate

**Branch:** `integration/c2pa-android-1.2.3-2027-01-02`  
**Status:** CI candidate built successfully; physical-device acceptance on the Samsung Galaxy A16 is still pending.  
**Production:** no merge, deployment, or YouTube API/server change is included in this branch.

## App identity

- App label: `VIRIFIXO`
- Existing package ID retained: `com.virifixo.mobile.safetytest`
- Android version code for the update candidate: `6`
- Android version name: `1.2.3`
- Last CI-verified APK size (run #1271): `8,648,082` bytes (under the 9 MiB budget); this build uses the committed lockfile and includes media, QR image, YouTube, and native PDF callback report-isolation guards.
- Last CI-verified APK SHA-256 (run #1271): `48ec08555817e172e6fe9f022e6282794a896bc09c1a411a9fc1bc47496fe889`.
- Persistent signing certificate SHA-256: `01efc3a7426f361c7c1e880d26beb98e22e77f627e4e7c05b792c0834c5823d1`.
- Keep the existing installed app; do not install a second package.
- The CI workflow must sign with the existing VIRIFIXO upload certificate (alias `virifixo-upload`) and verify its full SHA-256 fingerprint before producing an updateable APK. If the required signing secrets are missing or do not match, the build must fail rather than produce an APK signed with a temporary key.

## Implemented in this candidate source

- A responsive Safety Center home screen with an always-visible report shortcut and direct cards for YouTube, local media, SafeLink/scam indicators, QR Shield, and guided account-security review.
- The account-security page is guidance only and clearly states that automatic account-compromise detection is not connected; it never asks for credentials.
- Report entry points no longer depend on finding a small off-screen grid item.

- YouTube video/channel metadata lookup through the existing Render endpoint `https://virifixo-1.onrender.com/api/verify`; the API key remains server-side.
- Local image/video preview and limited JPEG EXIF inspection; media bytes are not uploaded.
- Video-frame extraction, sampling, and thumbnails are removed from this candidate. The local media flow does not generate or display sampled video frames.
- SHA-256 fingerprinting for files up to 64 MB. Larger files receive an explicit “not calculated” status to avoid excessive on-device memory use.
- A unified evidence report with report ID, generation time, first-line outcome and next action, expandable evidence details, and explicit NOT TESTED / NOT PERFORMED disclosures.
- Report snapshots are kept in memory only and are cleared when the app page reloads or closes; YouTube response data is not written to localStorage or sessionStorage.
- SafeLink local URL-structure review and QR Shield payload review; no destination is opened automatically.
- QR image decoding uses the browser BarcodeDetector when available and a bundled offline jsQR fallback otherwise; the QR image report also records a SHA-256 fingerprint.
- Android `ACTION_SEND` text-link reception for shared links, plus explicit Paste buttons. Shared links are only prefilled; no check or link opening occurs automatically.
- Native Android PDF export uses the Storage Access Framework to select a destination, renders the report WebView into A4 PDF pages, and reports success only after the PDF stream is written. Plain-text save and sharing remain separate actions.
- App label updated to VIRIFIXO while preserving the installed package ID.

## Honest capability limits

- YouTube checks retrieve public metadata; they do not establish authenticity, publisher identity, account security, or malware status.
- SafeLink and QR Shield are limited local heuristic checks, not antivirus and not reputation lookups.
- AI-generated media and forensic manipulation detection are NOT TESTED because no detector is integrated.
- SHA-256 identifies exact file bytes only; it does not prove authorship or authenticity.
- The Android share receiver accepts shared text links; it does not import or upload shared media files. Non-YouTube social links (including Reels) are reviewed as URL text only; the hosted video is not fetched or analyzed.
- Report export does not add malware scanning, AI detection, or authenticity verification; it only formats the existing evidence report as a PDF.

## Build and validation

From this directory:

```bash
npm install --no-audit --no-fund
npx cap add android
node scripts/configure-android-native.mjs
npx cap sync android
cd android
./gradlew assembleDebug
```

The GitHub Actions workflow runs JavaScript and API-boundary checks, report and QR regression tests, EXIF parser tests, native share-intent configuration tests, dependency audit, Android build, package/version/size checks, and upload-certificate verification. The latest CI-verified APK for this candidate was built in [run #1280](https://github.com/ashrafhanfy1988-svg/virifixo/actions/runs/53262235219) from PR #154 head `fdcee0dbc2938eea03a63c820a3cdebc70139534`, Android 1.2.3 / versionCode 6. APK size: 8,648,262 bytes; APK SHA-256: `87faf96f7e47a10baf3e3746e743aedaf498a33c460442a9b8bfc52529a15075`. Run #1280 passed 107 Node tests and 12 C2PA tests with zero failures, installed 102 locked dependencies using `npm ci`, passed EXIF checks, dependency audit, package/version/size checks and persistent signer verification. The signer certificate SHA-256 matched `01efc3a7426f361c7c1e880d26beb98e22e77f627e4e7c05b792c0834c5823d1`. The [APK artifact #18451047112](https://github.com/ashrafhanfy1988-svg/virifixo/actions/runs/53262235219/artifacts/18451047112) was downloaded and independently extracted; its size and SHA-256 matched the CI log. A later documentation-only repeat build, [run #1283](https://github.com/ashrafhanfy1988-svg/virifixo/actions/runs/53262744363), produced a byte-identical APK with the same SHA-256; [artifact #18450454653](https://github.com/ashrafhanfy1988-svg/virifixo/actions/runs/53262744363/artifacts/18450454653) was independently extracted and compared byte-for-byte with run #1280. The first-screen report exposes audio, image/video, AI/deepfake, viruses/malware, link/QR/phishing, hacker/account/device intrusion, and source/publisher categories. QR scans identify the QR category explicitly and distinguish decoding from destination checking; a decoded QR with no SafeLink result now says the destination was not checked. Local media review is limited to supported metadata and preview; no visual/audio detector, antivirus engine, or device/account intrusion monitor is integrated, so these statuses remain NOT VERIFIED / NOT SCANNED / NOT CHECKED. [C2PA runtime run #49](https://github.com/ashrafhanfy1988-svg/virifixo/actions/runs/53262655977) passed all four official fixtures (no manifest, valid signed JPEG, invalid-signature JPEG, signed MP4), five delayed-result browser race tests, and a real browser first-screen report test covering local image, SafeLink, QR decode-only, malware/intrusion states, and Arabic/English rendering. Remote manifest fetching, online trust-list, revocation and OCSP lookups were disabled. This candidate remains untested on the physical Galaxy A16; Android CI success does not validate PDF save/reopen or on-device Arabic pagination. `mobile/package-lock.json` is committed as lockfile v3 (128 package entries, 57,372 bytes; commit `f081ef1f1395dff140bdd2dc96350823ec3f2752`). The Android workflow consumes this committed lockfile with `npm ci --no-audit --no-fund` only.

**APK compact-build budget:** 9 MiB, including the locally bundled C2PA WebAssembly engine.  
**Required device acceptance:** candidate `1.2.3` / code `6` has not yet been certified on the physical Galaxy A16. Install as an update to the existing package only after confirming the exact signing fingerprint; then test incoming Share from YouTube/browser/social apps, paste, YouTube video and channel checks, offline/error handling, local image/video, SHA-256, SafeLink, QR image decoding, report export, Arabic/English layout, and no automatic link opening. The earlier 1.2.0 device tests do not certify 1.2.3. See [DEVICE-ACCEPTANCE-CHECKLIST.md](DEVICE-ACCEPTANCE-CHECKLIST.md) for the detailed pass/fail steps.

No Play Store publication, production deployment, service-key change, or YouTube API quota/configuration change is authorized by this branch.
