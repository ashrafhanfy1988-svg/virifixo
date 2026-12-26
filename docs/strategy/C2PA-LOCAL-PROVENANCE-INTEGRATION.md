# VIRIFIXO — Local C2PA / Content Credentials integration

**Status:** Recommended technical direction; research and architecture only. No SDK has been installed and no media is uploaded.

## Why this matters

VIRIFIXO already reports YouTube metadata, local EXIF/video-frame evidence, and local URL/QR indicators. A C2PA reader would add a standards-based provenance layer: detect and inspect Content Credentials attached to supported media, validate their manifest/signature, and present the result alongside the existing evidence.

This is complementary to OpenAI Content Provenance and Adobe Content Authenticity:
- It gives Adobe/CAI a concrete integration path for its open standard.
- It gives OpenAI a standards-based provenance signal that can be presented alongside supported OpenAI provenance signals.
- It gives Reuters/Getty and media teams a structured way to inspect credentials without treating metadata as proof of truth.

## Official SDK finding

The current official CAI JavaScript monorepo is 'contentauth/c2pa-js':
- '@contentauth/c2pa-web' is the browser SDK for reading and validating C2PA manifests in a browser.
- '@contentauth/c2pa-node' is a Node.js native add-on for server-side processing; it is not a browser dependency.
- The current browser package inspected on 19 December 2026 is version 0.17.5 and is MIT licensed.
- The Node package inspected is version 0.12.5 and declares Node.js >=22.
- The current CAI docs say the legacy 'c2pa-js' repository is deprecated; use the new 'contentauth/c2pa-js' monorepo.
- CAI's integration guidance says to contact the CAI team before planning an embedded integration; do not assume a desktop library or prebuilt binary works unchanged.

Official sources:
- SDK overview and library selection: https://opensource.contentauthenticity.org/docs/introduction/
- JavaScript SDK docs: https://opensource.contentauthenticity.org/docs/c2pa-js/
- Browser package README: https://github.com/contentauth/c2pa-js/tree/main/packages/c2pa-web
- Browser package manifest/version/license: https://github.com/contentauth/c2pa-js/blob/main/packages/c2pa-web/package.json
- Node package manifest and engine requirement: https://github.com/contentauth/c2pa-js/blob/main/packages/c2pa-node/package.json
- Current repository: https://github.com/contentauth/c2pa-js
- Deprecated legacy repository: https://github.com/contentauth/c2pa-js-legacy

## Recommended architecture

### Phase 1 — Local credential inspection
- Use '@contentauth/c2pa-web' in the Android/WebView client to read a user-selected local file via a browser Blob/File reader.
- Keep file bytes on-device; do not upload the media to VIRIFIXO or to a third-party provider.
- Return a normalized report with:
  - credential present / absent;
  - manifest parse result;
  - signature validation result;
  - signer identity and certificate-chain information when available;
  - ingredient/history assertions when present;
  - unsupported format, malformed manifest, and validation errors;
  - explicit limitations and SDK version.
- Keep this result separate from EXIF and AI-origin detection. C2PA absence does not prove manipulation, and a valid signed manifest does not prove the depicted scene is true.

### Phase 2 — Trust verification
- Separate local manifest parsing from trust evaluation.
- Verify trust using the SDK's supported trust configuration and current trust resources.
- Review all remote trust-anchor, timestamp, and manifest-fetch behavior with CAI before enabling it.
- If trust resources require network access, add only the verified hosts to the app's CSP and explain the data flow to users. Do not broaden the current allowlist to arbitrary HTTPS.
- Distinguish 'signature valid' from 'signer trusted' and from 'content truthful'.

### Phase 3 — Report integration
- Add a C2PA section to the local media report and TrustCheck schema.
- Include SDK/version, asset hash, timestamp, supported format, manifest presence, validation status, trust status, and evidence limitations.
- Do not use a single green/red score to collapse all provenance signals into a truth verdict.

## Build and platform constraints

- The browser SDK uses WebAssembly and a worker. The recommended separate-WASM import requires a bundler/resource configuration; the inline entry point avoids a separate WASM fetch but increases JavaScript bundle size significantly.
- VIRIFIXO currently uses a plain local HTML/JavaScript asset pipeline. A safe integration requires a reproducible bundling step, local WASM/worker assets, CSP updates, APK-size measurement, and Android WebView testing.
- The current backend runtime supports Node.js >=20. The official '@contentauth/c2pa-node' package requires Node.js >=22; do not add it to the current Render backend without a separately approved runtime migration and patched-version check.
- The current browser SDK's network/trust behavior must be audited before any production integration. Browser trust resources use the browser/OS trust path, not the Node Rust TLS stack.
- MIT license is favorable, but third-party notices and transitive dependency/license audits are still required.

## Integration gates

1. Ask the existing CAI community contact to route a technical question to the CAI SDK/integration team. Do not assume that the community contact is an acquisition or engineering contact.
2. Confirm supported Android WebView versions, file formats, trust-anchor configuration, offline behavior, worker/WASM bundling, and allowed UX disclosures with CAI.
3. Prototype against public C2PA sample assets only; do not upload user files.
4. Measure APK size, memory, performance, and validation behavior on the Galaxy A16.
5. Add regression tests for valid, absent, malformed, untrusted, expired, and unsupported credentials.
6. Complete privacy, dependency, license, and security review before enabling the feature.

## Current product statement

C2PA integration is a proposed next capability, not a current VIRIFIXO feature. VIRIFIXO does not yet inspect or validate C2PA manifests. No SDK dependency, API key, external request, production change, or outreach was made as part of this research.
