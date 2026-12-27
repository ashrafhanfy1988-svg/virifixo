# VIRIFIXO Unified Engine Registry

Status: isolated integration foundation. Runtime and device acceptance remain pending.

This branch adapts the existing local SafeLink and QR Shield analyzers and the shared Document Verification module into one evidence structure. It explicitly returns NOT_TESTED for AI media detection, malware scanning and C2PA provenance validation because those engines are not connected.

## Privacy boundaries
- SafeLink and QR checks operate on supplied text locally; no destination is opened or sent.
- Document review receives the selected local image, decoded dimensions and supported metadata only.
- No media upload, threat-provider request, or credential is added.
- NO_OBVIOUS_FLAGS is not a safety verdict.
- Document PARTIAL_REVIEW is not identity verification or proof of authenticity.

## Browser load order
Load shared/document-verification/profiles.js, then shared/document-verification/engine.js, then mobile/www/analysis-engine-registry.js after SafeLink and QR scripts. The adapter is exposed as window.VIRIFIXOEngineRegistry.

## Validation
Run `npm test --prefix mobile`. Android WebView and desktop preview acceptance are still required; this branch must not be treated as release-ready.
