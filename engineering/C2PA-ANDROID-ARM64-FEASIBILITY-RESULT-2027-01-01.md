# C2PA Android ARM64 Feasibility Result — 2027-01-01

## Build
- Workflow: https://github.com/ashrafhanfy1988-svg/virifixo/actions/runs/53162108443
- Result: SUCCESS.
- Pinned upstream release: C2PA Android 0.1.2.
- Native packaging/download restricted to arm64-v8a.
- Artifact: `virifixo-c2pa-android-arm64-feasibility.zip`
- Artifact ID: 18410402354.
- Artifact ZIP size: 19,308,325 bytes.
- Artifact ZIP SHA-256: `e414c0a83bc87c78c2a51e467e1aa6e39a4ff347ed3ac4db39ad56d4ed1a044d`.

## Measured AAR
- `c2pa-release-arm64-only.aar`: 9,471,638 bytes (about 9.03 MiB).
- AAR SHA-256: `d826a4b9999378604c4a9b6b9573b2894daeb81d228c610f445c4f84a0d9ed5c`.
- AAR archive entries include:
  - `classes.jar`: 574,021 bytes.
  - `libc++_shared.so`: 1,292,904 bytes.
  - `libc2pa_c.so`: 21,128,840 bytes uncompressed.
  - `libc2pa_jni.so`: 59,360 bytes.
- The compressed AAR itself exceeds the current 8 MiB compact-app target before considering transitive runtime dependencies. The main native library is about 20.15 MiB uncompressed. The final APK delta has not been measured and must not be inferred directly from AAR size.

## Runtime dependency footprint
The generated report records a non-trivial AndroidX/Kotlin/Material runtime dependency graph. These dependencies are not all embedded inside the AAR archive and would be resolved by Gradle during app integration. Therefore the final APK size would be larger than the AAR alone in a typical integration; the exact delta remains unmeasured.

## Decision
Do not add this dependency to the core compact VIRIFIXO APK at this stage. It exceeds the compact-app budget even before runtime dependencies, and no integration, offline manifest validation test, malformed/tampered/absent manifest test, or physical Android 16 test has been performed.

C2PA is a provenance/manifest validation mechanism. It is not a general AI-generated media, deepfake, compositing, or manipulation detector. Absence of a C2PA manifest is not evidence of manipulation or AI generation.

A future optional module may be reconsidered only with a measured APK delta, license/dependency review, offline validation corpus, resource measurements, and physical-device acceptance. Until then, AI/deepfake remains `NOT VERIFIED` and provenance verification remains unavailable/not implemented in the app.

## Release controls
This is a feasibility result only. No application dependency was changed, no APK was rebuilt with C2PA, no merge to main or production deployment occurred, and no user media was uploaded to an external service.
