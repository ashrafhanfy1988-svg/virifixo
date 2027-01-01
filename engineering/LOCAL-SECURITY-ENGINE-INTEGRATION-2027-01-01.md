# VIRIFIXO Local Security Engine Integration — Engineering Decision Record
Date: 2027-01-01
Branch: spike/local-security-engines-2027-01-01
Status: feasibility and integration gates; no engine is claimed integrated.

## Product priority
The three decision-critical capabilities are:
1. File malware scanning.
2. AI-generated / manipulated image, video, and audio assessment.
3. Device/account compromise signals, with a strict distinction between device security posture and identifying an attacker.

The existing SafeLink/QR URL parser is a local heuristic only. It does not query DNS, reputation, destination content, certificates, or antivirus services. SHA-256 is an evidence fingerprint, not a malware verdict.

## Hard privacy and release constraints
- Selected local media remains on-device. Do not upload file bytes, extracted frames, audio, QR payloads, or private URLs to third parties.
- No paid services, API credits, subscriptions, or external scanning providers.
- No main-branch merge, production deployment, YouTube API/configuration change, or external company outreach from this spike.
- A feature is not exposed as a successful scan until a real engine/model ran, its version and database/model version are recorded, and its result is attached to the exact file/report ID.
- Engine missing, signatures stale, unsupported format, timeout, or partial scan must produce NOT SCANNED / INCOMPLETE, never CLEAN / SAFE.
- Keep per-report isolation across YouTube, local image/video, SafeLink and QR.

## Malware engine decision
### Candidate A: ClamAV / libclamav
ClamAV is an actual open-source antivirus toolkit with a native scanning engine, command-line scanner, daemon, and signed signature databases. It is a candidate for a device-local file-scanning proof of concept, but the official project documentation describes Linux real-time protection and does not provide a ready-made Android/Capacitor integration.
Official references:
- https://docs.clamav.net/
- https://docs.clamav.net/manual/Usage/Scanning.html
- https://docs.clamav.net/manual/Development/libclamav.html
- https://docs.clamav.net/manual/Signatures.html

Required spike before integration:
- Establish whether libclamav can be built reproducibly for Android arm64-v8a with the current NDK and all required dependencies.
- Measure APK/AAB size, memory, CPU, scan throughput, archive limits, and signature database storage/update costs.
- Verify signature database authenticity/update path and offline behavior.
- Check GPLv2 obligations and distribution implications before bundling.
- Scan only user-selected files through Android's Storage Access Framework; never claim whole-device or other-app-private-data scanning.

### Candidate B: YARA-X
YARA-X is a Rust pattern-matching engine. It can add curated file-pattern rules and triage indicators, but it is not a replacement for a full antivirus engine and a no-match result must not be called virus-free.
References:
- https://docs.rs/yara-x/latest/yara_x/
- https://github.com/VirusTotal/yara-x

Potential role: optional secondary rule-based evidence layer after Android native build, rule provenance, false-positive tests, and update mechanism are validated.

## AI / deepfake decision
- No single universal AI detector is accepted as reliable for every image, video, and audio source.
- Evaluate candidate models against a reproducible benchmark and held-out datasets before selecting one. DeepfakeBench documents standardized comparison of multiple image/video detectors and datasets:
  https://github.com/SCLBD/DeepfakeBench
  https://arxiv.org/abs/2307.01426
- Do not deploy a research model based only on a model-card claim. Record model license, supported media types, preprocessing, training/evaluation domains, thresholds, calibration, false-positive and false-negative rates, hardware requirements, and robustness after social-media recompression.
- First practical milestone: local C2PA Content Credentials parsing/validation where supported. C2PA is provenance evidence, not a general AI detector or truth detector. Missing credentials do not mean content is AI-generated or fake.
  References:
  https://spec.c2pa.org/specifications/specifications/2.3/explainer/Explainer.html
  https://c2pa.org/faqs/
- OpenAI's provenance documentation also explicitly says supported provenance signals are not a general-purpose detector for all AI systems:
  https://developers.openai.com/api/docs/guides/content-provenance

## Device / account intrusion decision
- A normal Android application runs in an application sandbox and cannot inspect other apps' private data. Android 11+ also filters visibility of installed apps by default.
  References:
  https://source.android.com/docs/security/app-sandbox
  https://developer.android.com/training/package-visibility
- Therefore do not promise to find "the hacker", inspect all installed apps, read other apps' sessions, or detect account compromise from a media URL.
- A separate, user-consented Device Security Posture module may report limited observable settings/signals (for example, OS security patch level, app integrity, enabled developer/debug settings where accessible, and user-authorized account security events through official account providers). Each signal must name its source and limitations. No secret tracking or credential collection.

## Implementation order and acceptance gates
1. Build a reproducible ClamAV Android arm64 feasibility prototype in an isolated branch. No app UI success state until a real EICAR test-file positive result, clean benign corpus negative results, archive handling tests, timeouts, and signature version reporting pass.
2. Evaluate YARA-X only as an additional rule layer, with curated signed/versioned rules and explicit "rule indicators" wording.
3. Add local C2PA provenance inspection for supported image/video/document types, including valid/invalid/absent/unsupported states. Do not label absent credentials as AI.
4. Benchmark at least two candidate AI-media detectors on held-out data before choosing one. Start with images; video and audio require separate validated pipelines.
5. Design a privacy-preserving device posture module separately from file/media checks.
6. Add integration tests proving every report shows the engine/model, version, exact target, performed/not-performed status, timestamp, and limitations. Test Arabic RTL, English LTR, PDF export, and report isolation.

## Current truth (must remain visible until gates pass)
- Malware / antivirus: NOT SCANNED.
- AI / deepfake / manipulation: NOT VERIFIED / NOT ANALYZED.
- Device/account intrusion: NOT CHECKED.
- SafeLink / QR: local URL/payload indicators only; no external reputation or antivirus.
- SHA-256: exact-file evidence fingerprint only; not a safety verdict.

## Decision
Proceed with a local-only ClamAV Android build feasibility spike first. Do not integrate or advertise ClamAV, YARA-X, C2PA, or an AI detector as operational until the acceptance gates above are met.

## Phase 0 findings — 2027-01-01
The official ClamAV platform documentation lists supported/tested Linux ARM64 distributions, macOS, and Windows, but does not list Android. It recommends 3 GiB+ RAM for standard signature-database use and 5 GiB free disk space for the ClamAV application. These are upstream recommendations, not measured VIRIFIXO requirements:
- https://docs.clamav.net/Introduction.html
- https://github.com/Cisco-Talos/clamav/issues/1179

In issue #1179, an upstream maintainer explicitly stated that Android / Termux X11 is not supported or tested by the ClamAV team. This is a significant support and reliability risk, even though community packaging and ports exist.

The upstream libclamav build has a substantial native dependency chain (bzip2, zlib, libxml2, PCRE2, OpenSSL, json-c, pthreads, and others). A Linux ARM64 cross-build recipe is not an Android NDK build recipe:
- https://github.com/Cisco-Talos/clamav/blob/main/INSTALL.md
- https://github.com/Cisco-Talos/clamav/blob/main/INSTALL-cross-linux-arm64.md

A community Android project (ClamGuard) advertises an arm64-v8a ClamAV-based APK, but it is not an upstream-supported integration and its release claims are not independent validation. It may be inspected as a research reference only; do not copy binaries or code into VIRIFIXO without a full source, provenance, license, security, and reproducible-build review:
- https://github.com/KEYTRON/ClamGuard

### Revised decision
**Do not yet commit to bundling ClamAV in VIRIFIXO.** The first phase is now a bounded feasibility comparison:
A. Reproducibly build and run an Android arm64 ClamAV prototype (not just Linux ARM64) with a signed/current database and EICAR test.
B. Independently inspect the ClamGuard build approach as a research reference, without importing its artifacts.
C. Compare install size, database size/update strategy, peak RAM, CPU/time per MB, archive limits, cold-start, offline operation, and license obligations on a physical Android 16 device.
D. If the Android native port cannot pass these gates within reasonable resource limits, stop the ClamAV path rather than ship a slow or unsupported scanner; evaluate another genuinely on-device engine with a clear license and test corpus.

### Privacy-safe test protocol
- Use the standard EICAR anti-malware test file only (not live malware), plus a benign test corpus.
- Generate test files locally; do not upload user media.
- Confirm positive detection of EICAR and no false positive on the benign corpus.
- Test corrupted/oversized archives, encrypted archives, unsupported formats, interrupted scans, stale/missing database, and signature update failure.
- Record exact engine build, signature database version, file SHA-256, scan completion state, and timestamp.
- A no-detection result must be described as "No known signature detected by [engine/version]" and never as a guarantee that the file is safe or virus-free.
- Do not request broad storage access. Scan only user-selected files granted through Android's Storage Access Framework.

### Scope boundary
A file scanner does not inspect the whole Android device, other apps' private data, account sessions, or network activity. It must not be presented as a hacker-detection or real-time device-protection product.

### Android/Bionic build route identified
The Termux package repository currently maintains a ClamAV build recipe for Android/Bionic with aarch64 support. Its recipe pins a ClamAV source tarball checksum and declares the Android-side dependency packages. Termux's package documentation describes building aarch64 packages in its official builder container. This is materially more promising than trying to reuse a Linux ARM64 binary:
- https://github.com/termux/termux-packages/blob/master/packages/clamav/build.sh
- https://github.com/termux/termux-packages/wiki/Building-packages
- https://github.com/termux/termux-packages/wiki/Build-environment

Important limitation: Termux packages are built for Termux's own Bionic runtime and filesystem prefix. A successful package build alone does not prove that the engine can be loaded from VIRIFIXO's Android application sandbox. The integration experiment must prove a JNI/native-library route without root or a shell executable, and must account for every shared-library dependency and runtime path.

A manual/branch-scoped GitHub Actions workflow was added at .github/workflows/clamav-android-spike.yml. It checks out the Termux package recipes at pinned commit 115b13a3f857020eefe73900c6479386e6856761 and builds the aarch64 ClamAV package in the Termux builder container. On 2027-01-01, the build step completed successfully: ClamAV 1.5.5 compiled and linked Android/Bionic ARM64 outputs including libclamav.so, clamscan, freshclam, clamd, and related tools. The subsequent package-inspection step initially failed because the artifact glob matched both clamav and clamav-static packages. The workflow was corrected to select the main clamav_<version>_aarch64.deb package only and to inspect ELF dependencies and package sizes. A corrected workflow run is in progress. This is a build-feasibility result only: no VIRIFIXO app binary is changed, no JNI loading has been proven, and no scan has been run on a physical Android device.

## C2PA Android integration candidate — provenance, not AI detection
The official Content Authenticity Initiative Android project provides Kotlin/JNI bindings around the C2PA Rust implementation. Its README documents Android API 28+, NDK-based builds, file/stream manifest reading and validation. The repository metadata identifies Apache-2.0 licensing. This is a practical candidate for a separate on-device provenance feature, subject to pinning and verifying a stable release, native ABI coverage, APK-size impact, and offline validation tests:
- https://github.com/contentauth/c2pa-android
- https://contentauth.github.io/c2pa-android/

The feature must distinguish: valid manifest/signature; invalid or tampered manifest; no manifest; unsupported format; and verification error. A valid C2PA manifest can provide signed provenance assertions, but it does not prove that every statement is truthful and does not detect AI-generated media in general. No manifest must never be treated as evidence of AI generation or manipulation.

The C2PA Android project is dual-licensed Apache-2.0 OR MIT according to its source headers and repository license files. Do not add a remote runtime service or signing server for this read-only verification feature. Build/pin the library locally and run all parsing/validation on the selected file on-device. Signing and remote signing capabilities are out of scope.


## Observed build result — 2027-01-01
- The Termux builder successfully compiled and linked ClamAV 1.5.5 for Android/Bionic aarch64 in GitHub Actions.
- The build log confirms installation of `libclamav.so`, `clamscan`, `freshclam`, `clamd`, and supporting libraries/tools into the Termux package staging prefix.
- The package build reported 15 ELF files and passed Termux's undefined-symbol checks after its exclusions.
- The first package-inspection attempt failed only because its selection pattern matched both `clamav-static` and `clamav`; it did not fail during ClamAV compilation.
- The workflow was narrowed to the main `clamav_<version>_aarch64.deb` package and extended to record package control metadata, ELF dynamic dependencies, and size information. The corrected run is pending/in progress at the time of this update.
- **Not yet demonstrated:** loading the native library inside the VIRIFIXO app sandbox; JNI bridge; signature database initialization/update; EICAR positive detection; benign-corpus negative results; Android 16 physical-device performance; APK size and memory impact.
- The Termux build recipe declares dependencies including json-c, libandroid-support, libbz2, libc++, libcurl, libiconv, libxml2, ncurses, openssl, pcre2, and zlib. These dependencies and their transitive shared libraries must be resolved for any app-bundled JNI prototype.
- Because Termux's build prefix and runtime assumptions differ from a normal Capacitor app, the next technical gate is a separate native-load/JNI proof-of-concept with no root and no shell-based scanner execution. Do not change the current app or its UI until that proof and the test protocol pass.


## Artifact inspection result — successful run 53155743722
Artifact: `virifixo-clamav-android-arm64-feasibility` (20,691,325-byte ZIP; expires 2027-01-08). The artifact was downloaded and its package metadata and ELF report were inspected.

### Confirmed package facts
- Main package: `clamav_1.5.5-1_aarch64.deb`, architecture `aarch64`, compressed size 7,503,576 bytes.
- Package metadata reports `Installed-Size: 28378` (approximately 27.7 MiB) for the ClamAV package's installed files, before separately declared dependency packages and signature databases.
- Included `libclamav.so` is 11,499,504 bytes (about 10.97 MiB).
- Included `libfreshclam.so` is 9,728,336 bytes (about 9.28 MiB).
- The package declares runtime dependencies: json-c, libandroid-support, libbz2, libc++, libcurl, libiconv, libxml2, ncurses, openssl, pcre2, and zlib.
- The ELF inspection identifies ARM aarch64 binaries using Android's `/system/bin/linker64`; the Termux-built executables and `libclamav.so` carry RUNPATH `/data/data/com.termux/files/usr/lib`.
- The package's own library dependency list includes Termux-side libraries such as `libandroid-support.so`, `libclammspack.so`, `libssl.so.4`, `libcrypto.so.4`, `libz.so.1`, `libbz2.so.1.0`, `libpcre2-8.so`, `libxml2.so.16`, `libjson-c.so`, and `libiconv.so`.

### Engineering conclusion
The Android/Bionic ARM64 build is now reproducible in the pinned Termux builder and the artifact inspection passes. However, the resulting package is **not drop-in compatible** with the VIRIFIXO Capacitor app:
1. The Termux RUNPATH is tied to Termux's private prefix, not VIRIFIXO's app-native library directory.
2. The package is much larger than the current 8 MB compact APK budget even before external dependencies and signature databases; `libclamav.so` alone exceeds that budget.
3. The package is not a JNI bridge and does not prove that `libclamav` can be safely loaded from the app sandbox.
4. The build artifact has not been executed on the user's Android 16 device and no EICAR/benign corpus test has been performed.

**Decision:** Do not bundle this package into the existing compact APK and do not mark antivirus scanning as available. A separate optional-engine prototype may be investigated only if it can be rebuilt for the app sandbox with a minimal dependency closure, no root, a JNI API, a clear signature-update mechanism, and acceptable optional storage/runtime costs. Otherwise, stop this ClamAV integration path. Keep VIRIFIXO's report state at `NOT SCANNED`.

### Artifact provenance
- Workflow run: https://github.com/ashrafhanfy1988-svg/virifixo/actions/runs/53155743722
- Artifact ID: `18407728699`
- SHA-256 of uploaded ZIP (GitHub artifact digest): `002dc55adcf2adbd1cba5b6744730a3c24a59aec8df8a9b5ef4bccf2b79e2356`


## C2PA Android release size and integration review — 2027-01-01
The official repository has a published immutable release `0.1.2` (2026-11-25). Its release asset `c2pa-release.aar` is 37,426,404 bytes (about 35.7 MiB). This is the AAR archive size, not the measured VIRIFIXO APK size; ABI filtering and build shrinking may change the final app delta, so a dedicated build measurement is still required.

The pinned release build configuration reports:
- `minSdk = 28` (Android 9+); the user's Android 16 device meets this minimum.
- Native ABI filters include arm64-v8a, armeabi-v7a, x86, and x86_64.
- Native C2PA Rust version pinned by the release: `v0.92.2`.
- Dependencies include AndroidX core/appcompat, Material, biometric, Kotlin coroutines/serialization, OkHttp, JNA AAR, and BouncyCastle libraries.
- The project supports manifest reading/validation as well as creation/signing. VIRIFIXO would use read-only manifest inspection only; no signing service, remote signer, or credential flow is needed.
- Source headers and repository license files identify dual licensing under Apache-2.0 OR MIT, rather than Apache-2.0 alone.

### C2PA decision
C2PA remains the most concrete provenance candidate, but the published AAR is large and bundles multiple ABI variants plus a broad dependency set. Do not add the full AAR to the compact VIRIFIXO APK without a size-reduced arm64-only build and measured APK delta. Investigate whether a read-only/minimal arm64 native build can exclude signing, UI, biometric, and other unused layers while retaining signature/manifest validation. If that cannot be done reproducibly with acceptable size and offline behavior, keep C2PA as a later optional module rather than expanding the core APK.

References:
- https://github.com/contentauth/c2pa-android/releases/tag/0.1.2
- https://github.com/contentauth/c2pa-android/blob/0.1.2/library/build.gradle.kts
- https://github.com/contentauth/c2pa-android/blob/0.1.2/library/gradle.properties
- https://github.com/contentauth/c2pa-android/blob/0.1.2/library/src/main/kotlin/org/contentauth/c2pa/C2PA.kt


## Additional reproducibility and provenance checks
- The downloaded ClamAV CI artifact ZIP was independently hashed in the working environment. Its SHA-256 matched the GitHub artifact digest exactly: `002dc55adcf2adbd1cba5b6744730a3c24a59aec8df8a9b5ef4bccf2b79e2356`.
- The extracted package's dynamic library paths were inspected directly. The RUNPATH dependency on `/data/data/com.termux/files/usr/lib` confirms the need for a dedicated application-sandbox relink/rebuild rather than copying the Termux package as-is.
- The official C2PA Android 0.1.2 release's AAR asset is 37,426,404 bytes. Its library build configuration includes four ABIs and dependencies such as JNA AAR, BouncyCastle, OkHttp, AndroidX, and Material. The published AAR size is not the final VIRIFIXO APK delta; however, it is a clear size risk against the 8 MB compact-app target. An arm64-only read-only build and measured APK delta would be required before any integration decision.
