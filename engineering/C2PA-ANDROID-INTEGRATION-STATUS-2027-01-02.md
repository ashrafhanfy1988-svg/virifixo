# VIRIFIXO Android — C2PA integration status (2027-01-02)

## Scope

This is an isolated Android 1.2.3 / versionCode 6 candidate. It adds local C2PA Content Credentials provenance validation for user-selected image and video files. It does **not** add antivirus scanning or a general AI-generated-media detector.

No production branch was changed, no merge was performed, and no user media was uploaded.

## Implementation

- SDK: `@contentauth/c2pa-web@0.17.5`, pinned.
- Bundler: `esbuild@0.28.2`, pinned.
- Local files: `mobile/www/c2pa-provenance.js`, `mobile/www/vendor/c2pa/` generated during CI, and `mobile/scripts/bundle-c2pa.mjs`.
- Worker and WebAssembly are bundled locally; the app has no CDN runtime dependency for C2PA.
- CSP permits WebAssembly compilation via `wasm-unsafe-eval`.
- `Reader` uses local WebAssembly processing. Remote manifest fetching, OCSP requests, signer-trust checks and timestamp-trust checks are disabled.
- The selected file is processed locally. The report records the selected file's MIME type and byte size as input context; this value is not an independent C2PA manifest-size comparison and must not be described as one.
- The C2PA result is shown separately in the media status cards, detailed report and text/PDF export.
- Video-frame extraction and thumbnails are removed from the media flow.

## Result semantics

| Status | Meaning |
|---|---|
| `NO_MANIFEST_FOUND` | No C2PA manifest found; this does not prove originality or AI-free content. |
| `MANIFEST_VALID_TRUST_UNCHECKED` | Manifest cryptographic integrity passed; signer trust/revocation was not checked. |
| `MANIFEST_INVALID` | Manifest or cryptographic integrity failure; provenance warning only. |
| `MANIFEST_PRESENT_UNTRUSTED` | Signer trust is not established. |
| `MANIFEST_PRESENT_UNVERIFIED` | Manifest exists but no conclusive validation state was returned. |
| `UNSUPPORTED_FORMAT`, `LIMIT_EXCEEDED`, `ERROR` | The check did not establish provenance. |

A valid C2PA manifest does not prove that a depicted scene is true and does not determine whether AI was used. Absence of a manifest is not evidence of manipulation.

## Real-sample validation

Workflow: https://github.com/ashrafhanfy1988-svg/virifixo/actions/runs/53247111377

All four official C2PA fixtures returned the expected results through the locally bundled browser SDK:

1. JPEG without Content Credentials — `NO_MANIFEST_FOUND` (61,720 bytes).
2. JPEG with valid Content Credentials — `MANIFEST_VALID_TRUST_UNCHECKED` (140,297 bytes).
3. JPEG with invalid signature — `MANIFEST_INVALID` (178,709 bytes).
4. MP4 video with signed C2PA provenance — `MANIFEST_VALID_TRUST_UNCHECKED` (15,456,823 bytes).

The runtime used the local WebAssembly worker. Remote manifest and OCSP lookups were disabled; the original test media was not uploaded by VIRIFIXO.

## Android CI result

Workflow: https://github.com/ashrafhanfy1988-svg/virifixo/actions/runs/53247226791

- Result: success.
- Automated app/API/EXIF/C2PA tests passed.
- Package: `com.virifixo.mobile.safetytest`.
- Version: `1.2.3`, versionCode `6`.
- APK size: 8,645,982 bytes (about 8.25 MiB), below the candidate 9 MiB CI budget.
- APK SHA-256: `93224f77e7b0a7bb9047504587023fdbdc4ad0a0487f9da4bd6018be65444d5a`.
- Signing certificate SHA-256 matches the configured persistent certificate: `01efc3a7426f361c7c1e880d26beb98e22e77f627e4e7c05b792c0834c5823d1`.
- Artifact ID: `18444014366`.
- Artifact ZIP SHA-256: `2dd6ed26b646ea8ce220a945f2a721587d1533b986c5abaf1272687bf3fec249`.
- Artifact link: https://github.com/ashrafhanfy1988-svg/virifixo/actions/runs/53247226791/artifacts/18444014366

## Remaining acceptance gates

1. Install this candidate on the physical Samsung Galaxy A16 (Android 16).
2. Test a JPEG with no C2PA manifest, a valid signed JPEG, an invalid-manifest JPEG, and a signed MP4 video.
3. Confirm Arabic and English report rendering, New Check isolation, and PDF export.
4. Measure first-run model/worker initialization, peak memory and processing time on-device.
5. Confirm that no media upload occurs in device network inspection.

Until these physical-device tests pass, the C2PA integration is **CI-validated, not device-validated**.

## Still not implemented

- Malware/antivirus scan: `NOT PERFORMED`.
- AI-generated or AI-manipulated image/video/audio detection: `NOT TESTED`.
- General authenticity or truth determination: `NOT ESTABLISHED`.

These must remain separate checks and must not be represented as completed by C2PA.
