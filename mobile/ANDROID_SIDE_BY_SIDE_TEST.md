# VIRIFIXO side-by-side Android safety test

- Test-only package ID: `com.virifixo.mobile.safetytest`.
- App label: `VIRIFIXO Safety Test`.
- This package is separate from the existing `com.virifixo.mobile.apipreview` installation.
- The branch is for physical-device acceptance testing only; do not merge it into the product branch or distribute publicly.
- No production service, website, YouTube API review setting, or billing change is authorized by this test work.

## Build verification status — 20 December 2026

- Current PR: [#67](https://github.com/ashrafhanfy1988-svg/virifixo/pull/67), draft only.
- Application and regression-test source reviewed: `b47f8ab713e4261e3ea20d25494e7608ca56669c`. This documentation-only correction is commit `73216e94ef842a280e2e6b502420c1da678e86d7`; check PR #67 for the latest branch head.
- Source-level static checks were completed for the current branch, including 129 regression assertions and JavaScript syntax checks.
- **No successful Android Actions build or APK artifact has been verified for the current branch head. Do not install or distribute an APK as if it contains the latest PR #67 changes.**
- The most recent independently verified APK is an older baseline from Actions run [#287](https://github.com/ashrafhanfy1988-svg/virifixo/actions/runs/50592378828), built from commit `5816cb0187891fbfd4f29e9bd378139dd1abb92f`, not the current PR #67 head. Its details are retained below for traceability only; it is not the current candidate.

### Previous verified baseline APK — not the current PR #67 build

- Artifact ID: `17352590660`; ZIP SHA-256: `b272807050ae35893868f512e9d74ad58c4a6717871831220f6ead4af10f35c1`.
- Extracted APK: `app-debug.apk`, 4,788,725 bytes; APK SHA-256: `87f7ff473d939df248d25e7ac50352915e530b7e46be6a7b0f32df6a8319437a`.
- Package ID: `com.virifixo.mobile.safetytest`; label: `VIRIFIXO Safety Test`.
- Signer certificate SHA-256: `01efc3a7426f361c7c1e880d26beb98e22e77f627e4e7c05b792c0834c5823d1`.
- That earlier run passed its build, package, signing, and artifact checks. It does not verify the later report persistence and Settings changes on the current branch.
- This is a debug/test APK, not a Google Play release. Galaxy A16 acceptance of the current PR #67 changes remains pending.

## Safe installation policy

- Do not replace, uninstall, or clear data from the existing working app.
- Do not install a new test APK until a successful build for the exact current branch head is available and its APK SHA-256, package ID, app label, and signer certificate have been checked.
- USB/ADB is optional; manual installation can be used after the exact APK is verified.
- If Android blocks an unverified APK, stop rather than bypassing the warning.

See `mobile/PHONE-ACCEPTANCE-CHECKLIST.md` for the acceptance sequence to use only after a current-head APK is verified.
