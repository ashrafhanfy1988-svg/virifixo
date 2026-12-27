# VIRIFIXO Unified Engine Registry — isolated integration

Status: implementation foundation; local adapters only. This does not mean all checks are complete or accepted for release.

## Scope
- Adapts the existing local SafeLink analyzer.
- Adapts the existing local QR Shield payload analyzer.
- Adapts the shared Document Verification report engine.
- Emits explicit NOT_TESTED entries for AI media detection, malware scanning, and C2PA validation.
- Preserves per-engine evidence, status, and limitations.

## Safety and privacy boundaries
- SafeLink and QR analysis remain local and do not open destinations.
- This registry performs no network requests and contains no provider credentials.
- Document images are processed by the existing local engine; no upload path is added.
- NO_OBVIOUS_FLAGS is not a safety verdict.
- Document PARTIAL_REVIEW is not identity verification or proof of authenticity.
- AI, malware, and C2PA are NOT_TESTED because no real detector/validator is connected.

## Runtime integration
Load the shared document profiles and engine before the registry, then load the registry after the existing SafeLink and QR scripts:

1. ../../shared/document-verification/profiles.js
2. ../../shared/document-verification/engine.js
3. analysis-engine-registry.js

The registry is exposed as window.VIRIFIXOEngineRegistry. The Android/desktop UI must call buildReport with only inputs the user explicitly selected or supplied. Do not pass YouTube URLs or metadata into local-media checks.

## Tests
Run from the mobile directory:

```sh
npm test
```

The new test suite checks local adapter behavior, warning mapping, privacy-safe evidence, and NOT_TESTED states. Runtime Android WebView and desktop-preview acceptance tests remain required.
