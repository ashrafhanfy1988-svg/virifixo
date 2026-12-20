# VIRIFIXO C2PA Provenance & Evidence Report — Product Specification

**Status:** Proposal / design-only. No runtime implementation or release is included in this change.
**Date:** 20 December 2026
**Scope:** Local image, audio, and video files selected by the user in the Android app and future desktop/web clients.

## 1. Why this capability matters

Media platforms, newsrooms, publishers, and rights libraries increasingly need more than a binary "AI or real" verdict. They need inspectable information about where an asset claims to come from, what edits are recorded, whether its Content Credentials validate, and what evidence is actually available.

This direction is complementary to platform-specific detectors and labels:

- YouTube asks creators to disclose realistic altered or synthetic content.
- Google is expanding SynthID and C2PA credential verification across its products.
- Reuters describes verification workflows involving origin tracing, geolocation, metadata inspection, and evidence-backed explanations.
- Getty describes combining technology, human review, provenance transparency, and C2PA.

VIRIFIXO should not claim to replace SynthID, platform moderation, newsroom verification, or a human forensic investigation. Its opportunity is to produce a clear, portable, reproducible evidence record from checks that it actually performs.

## 2. Proposed feature

Add a local-first **Origin & Edit History** section to the existing media report. The report reads C2PA Content Credentials when present, validates them using a maintained C2PA implementation, and explains the result in plain language.

### 2.1 Credential discovery and validation

For supported local media files, attempt to:

1. Detect whether an embedded C2PA manifest / Content Credentials record is present.
2. Parse the active manifest and available ingredient/parent manifests.
3. Validate manifest structure, asset binding / hard binding, cryptographic signature, certificate chain, and trust status using the SDK's supported validation facilities and configured trust list.
4. Extract available assertions, including creator/tool identity, creation or modification actions, ingredients, and declared edits.
5. Preserve the SDK's validation statuses and warnings in the report; do not flatten different failure states into a single "fake" result.

The UI must distinguish at least these states:

- **Valid credentials / trusted signer:** the available credential and signature checks passed under the configured trust policy. This does not prove that the depicted event or claims are true.
- **Valid signature / signer not trusted:** cryptographic validation may pass, but the identity is not trusted under the current trust list.
- **Credentials present / validation failed:** show the precise available validation reason; do not call the asset fake.
- **Credentials present / incomplete or unsupported validation:** say exactly which checks could not be completed.
- **No credentials found:** say that no C2PA credentials were found in the inspected file. This is not evidence that the media is fake or AI-generated.
- **Credential retrieval unavailable:** if a remote manifest is referenced but cannot be safely or successfully retrieved, report that limitation. Remote retrieval must be disabled by default in the first implementation.

### 2.2 Evidence fingerprint

For every local file inspection, compute and display:

- SHA-256 of the exact inspected file bytes.
- File size, detected media type, and inspection time in UTC.
- App and C2PA engine versions.
- Whether the report describes the original file or a transformed/exported copy.

A cryptographic file hash identifies the exact byte sequence; it does not identify the author or establish provenance by itself.

### 2.3 Edit and ingredient timeline

Where supported by validated credentials, show a chronological, source-attributed list of declared actions and ingredients. Clearly label these as **credential assertions**, not independently witnessed events.

If credentials are absent or incomplete, show the timeline as unavailable rather than inferring edits from metadata alone.

### 2.4 Evidence report export

Extend the existing local report export with an optional **Provenance Evidence** section containing:

- File fingerprint and inspection context.
- Credential discovery result.
- Manifest / ingredient summary.
- Signature, binding, certificate-chain, and trust-list outcomes separately.
- Declared actions and timestamps, where present.
- SDK warnings and unsupported checks.
- Existing EXIF and local video-frame observations, kept in separate sections.
- A concise limitations statement.

The exported report should be reproducible and should never describe a pending, unsupported, or unavailable check as passed. The report is an inspection record, not a legal certification or a guarantee of authenticity.

## 3. Privacy and security requirements

- Parse user-selected files locally on the device. Do not upload media, thumbnails, extracted frames, manifests, or hashes to VIRIFIXO servers.
- Do not add analytics or telemetry containing filenames, file contents, hashes, or credential identities.
- Disable network access for remote-manifest retrieval in the first release. A later opt-in design must use strict URL, redirect, size, timeout, and private-network protections.
- Treat media files and all embedded manifests as untrusted input. Use bounded parsing, file-size limits, timeouts, memory limits, and cancellation.
- Keep the existing YouTube public-metadata workflow separate; do not download YouTube videos or imply that a URL-only metadata check performs C2PA file validation.
- Do not sign files or create new credentials in this feature. It is read-only verification.
- Do not introduce paid services, API keys, production configuration changes, or new external data transfers without explicit approval.
- Record SDK license and transitive dependency notices before integration.

## 3.1 Android implementation feasibility review (20 December 2026)

The official Content Authenticity Initiative repository `contentauth/c2pa-android` provides native Android Kotlin bindings over the C2PA Rust implementation through JNI and an AAR. Its README documents manifest reading and validation, stream-based `Reader` APIs, and an Android API 28+ prerequisite. The repository documents JitPack installation with `com.github.contentauth:c2pa-android:1.0.0`; its current `library/gradle.properties` pins the native Rust engine to `c2paVersion=v0.92.2`.

This is a materially better Android integration route than attempting to run the desktop Rust SDK directly inside the existing Capacitor WebView. It remains an integration candidate, not yet a dependency approved for the production app.

Compatibility decision:
- The current VIRIFIXO Android app has a lower minimum SDK than API 28. Do not raise the whole app's minSdk solely for C2PA.
- Gate the native C2PA feature on Android API 28+ and show an explicit unsupported-device state below API 28.
- Verify the exact AAR, transitive dependencies, ABI coverage, APK/AAB size impact, license notices, and compatibility with the existing Capacitor/Gradle toolchain before merging.
- The upstream Android SDK build documents an Android NDK and Make prerequisites. Confirm that the pinned native archives can be consumed without adding a costly or fragile native build to every app CI run.
- Use the upstream read/validate APIs only. Do not include signing, certificate enrollment, signing servers, or any write-back path in the first VIRIFIXO release.

## 3.2 Native proof-of-concept acceptance gates

Build an isolated native Android proof of concept before connecting it to the existing report UI. The proof of concept must:
1. Open a user-selected local file through a bounded stream/content-URI path; do not copy media to a VIRIFIXO server.
2. Read the manifest with the official Android `Reader` API and return a small, versioned JSON result to the Capacitor layer.
3. Distinguish at least: no manifest, manifest parse failure, cryptographically valid but untrusted/unknown signer, trusted signer under a current official trust list, and incomplete/unsupported validation.
4. Preserve individual validation findings and warnings. Never convert an exception, missing trust list, or unsupported format into a "valid" result.
5. Keep the original file unchanged; test before/after SHA-256 equality.
6. Run on an Android API 28+ emulator and the target Samsung Galaxy A16. Also verify the below-API-28 fallback if an emulator is available.
7. Include fixtures for a valid trusted manifest, valid signature with an untrusted signer, invalid/tampered binding, malformed manifest, and media without credentials. If an authoritative fixture cannot be obtained, mark that test as blocked rather than manufacturing a passing fixture.

Trust policy:
- C2PA's current trust list and TSA trust list are distinct. The official documentation says the legacy Interim Trust List was frozen on 1 January 2026 and is superseded.
- The first implementation must not label a signer "trusted" merely because a signature parses or verifies. Trust must be based on the official current C2PA trust list, with its source/version/update time recorded.
- If the trust list is unavailable or stale, report cryptographic validity separately and set signer trust to "unknown"; do not silently fall back to the frozen legacy list.
- Remote manifest retrieval and network-dependent revocation checks remain disabled by default. Any later opt-in network behavior requires a separate threat model and explicit user consent.

## 4. Implementation approach to evaluate

Prefer the official Content Authenticity Initiative / C2PA open-source SDK over a home-grown manifest parser.

Candidate components to evaluate:

- `contentauth/c2pa-rs`: Rust SDK for reading and validating C2PA manifests and, in supported workflows, creating/signing manifests. VIRIFIXO would use the read/validate path only.
- `contentauth/c2pa-python`: possible server/desktop prototyping route, but not the default Android runtime choice.
- `contentauth/c2pa-conformance-tool`: useful reference for local browser-side validation and trust-list presentation.

Before selecting an Android integration, verify current SDK release, supported media formats, Android/WebView or WebAssembly compatibility, binary size, memory behavior, license obligations, and ability to validate against the official C2PA Conformance Trust List. Do not assume every format or every validation status is supported.

Official references:
- C2PA Rust SDK: https://github.com/contentauth/c2pa-rs
- C2PA Python SDK: https://github.com/contentauth/c2pa-python
- C2PA Conformance Tool: https://github.com/contentauth/c2pa-conformance-tool
- C2PA supported formats: https://github.com/contentauth/c2pa-rs/blob/main/docs/supported-formats.md
- YouTube altered/synthetic disclosure: https://support.google.com/youtube/answer/14328491
- Google content-origin and editing transparency: https://blog.google/innovation-and-ai/products/identifying-ai-generated-media-online/
- Reuters verification services: https://reutersagency.com/solutions/verification-services/
- Getty AI-free imagery policy: https://www.gettyimages.co.uk/company/ai-free-imagery-policy

## 5. Acceptance tests required before any release

### Functional
- Valid signed test asset: manifest, signer, binding, ingredients, and assertions are displayed accurately.
- Invalid signature / altered asset: validation failure is shown with the SDK reason; no generic "fake" verdict.
- Unknown or untrusted signer: clearly distinguished from invalid signature.
- No-manifest asset: "No credentials found"; no inference of AI generation or manipulation.
- Unsupported or malformed manifest: safe, bounded failure; app remains responsive.
- Multiple ingredients / parent manifests: ordering and relationships are preserved.
- File changed after inspection: report is invalidated and the new bytes are re-hashed.
- Exported report matches the displayed validation result and includes app/SDK versions.

### Privacy and security
- Instrumented tests confirm no media bytes, hashes, thumbnails, or manifest content are sent over the network.
- Oversized, malformed, truncated, and adversarial files cannot crash or hang the app.
- Cancellation and low-memory behavior are tested on a physical Android device.
- No remote URL is fetched in the initial release.
- Dependency/license and vulnerability review is recorded.

### Compatibility
- Test each supported format explicitly; unsupported formats must be labeled.
- Verify Arabic and English reports, accessibility, and readable long manifests.
- Measure APK size, parse latency, and peak memory on the Samsung Galaxy A16 class device.
- Preserve current YouTube metadata checks, SafeLink, QR Shield, EXIF, and playback behavior.

## 6. Delivery phases

1. **Design and dependency audit (this proposal):** no runtime changes.
2. **Local proof of concept:** a separate branch and test fixtures; read-only C2PA parsing on a small supported format set.
3. **Validation and evidence UI:** separate status states, timeline, and report export.
4. **Security and device acceptance:** adversarial fixtures, privacy instrumentation, resource limits, Arabic/English, and physical-device testing.
5. **Release decision:** only after review and explicit approval. Keep all work isolated from the live website, Render API, Google Cloud settings, YouTube API review, and public distribution until authorized.

## 7. Explicit non-goals

This feature does not:
- Determine whether a story, scene, person, or event is truthful.
- Prove that a file without credentials is fake, AI-generated, or manipulated.
- Guarantee that valid credentials mean the media is authentic.
- Replace SynthID or other vendor watermark detectors.
- Claim geolocation, deepfake, face, voice, or AI-generation detection unless a separately tested engine is later integrated.
- Transfer or resell YouTube API access, or imply YouTube/Google endorsement.

## 8. Why this is commercially relevant

A validated, local-first provenance report could be useful to newsroom verification desks, platform trust-and-safety teams, creator-support workflows, rights libraries, and enterprise media archives. Its differentiator should be interoperability, transparent uncertainty, privacy-preserving inspection, and exportable evidence—not an unsupported universal "AI detector" claim.

**Decision requested at the next engineering gate:** approve a separate local proof-of-concept branch after SDK, license, Android compatibility, and trust-list review. No production or public release is implied by this specification.
