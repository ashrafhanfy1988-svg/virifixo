# VIRIFIXO Android — C2PA experimental integration

Status: isolated experimental branch only. This work is not merged into the approved Android branch or production.

- Pinned SDK: `@contentauth/c2pa-web@0.17.5`.
- Local browser assets: `c2pa-web.js`, `c2pa_worker.js`, and `c2pa_bg.wasm`.
- Media analysis runs locally for supported JPEG, PNG, WebP, MP4 and QuickTime inputs, with a 64 MB limit.
- Remote manifest retrieval, online signer trust, timestamp trust and OCSP checks are disabled.
- C2PA findings are appended to the local media report; they do not upgrade malware or AI-detection checks.
- A valid C2PA manifest is not proof that the depicted scene is true or that AI was not used.
- No media file is uploaded by this C2PA adapter.

Acceptance gates:
1. Unit tests pass.
2. Official public C2PA runtime samples pass in Chromium.
3. Android debug build contains all three C2PA assets and stays below the experimental 9 MB APK ceiling; the existing production budget is unchanged.
4. APK is installed and tested on the Samsung Galaxy A16 before any integration is considered for the approved branch.

Do not merge, publish, or change YouTube/API configuration from this branch without a separate approval.


The experimental APK measured 8,622,243 bytes (about 8.62 MB) before the ceiling adjustment. This is below the isolated 9 MB test ceiling. The approved Android branch and production size policy are unchanged.
