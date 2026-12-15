# Local Media Processing: Resource Guards and Security Boundaries

## Current controls verified in the staging source

- The shared local media picker rejects unsupported image MIME types and accepts video MIME types reported by the browser.
- The browser-side file handler rejects files larger than 500 MiB before creating an object URL or starting preview/analysis.
- Image EXIF parsing is performed locally with ExifReader; the selected file is passed to the local parser, not to the VIRIFIXO API.
- Video preview uses a browser object URL. Five sample frames are rendered into a canvas bounded to 480 pixels on its longest side.
- Frame seeking has a 10-second timeout per frame; extraction checks that the selected file has not changed.
- Object URLs are revoked when the selection is cleared or replaced.
- QR image decoding has separate limits: 10 MiB input, 40 million decoded pixels, 4,096 characters per payload, and at most 20 returned QR payloads.

## Important limitations and residual risks

- The 500 MiB general media cap is a file-size ceiling, not a guarantee against browser memory pressure or decoder vulnerabilities.
- Browser-reported MIME types and filename extensions are not cryptographic proof of file format. The browser decoder remains the parser boundary.
- The current media workflow does not impose a maximum video duration. A very long video may still consume time during metadata loading or seeking even though frame output dimensions are bounded.
- EXIF parsing has no separate smaller image-byte ceiling or explicit pixel ceiling in the current shared media workflow.
- Browser media decoders and metadata libraries must be kept updated; a local-only design reduces upload exposure but does not eliminate client-side parser risk.
- Local preview, EXIF, and frame extraction are supporting indicators, not malware scanning and not proof of authenticity.

## Privacy boundary

The media file and extracted frames are processed in the browser. The application code should not attach local media bytes, object URLs, or frame data to API requests. API calls for public YouTube metadata and SafeLink URL analysis are separate workflows. SafeLink URL transmission requires the separate explicit-consent proposal; QR payload review remains local.

## Release gates

1. Run the full Node test suite on the exact proposed commit.
2. Browser-test supported image/video formats, corrupt files, empty files, oversized files, large dimensions, long videos, rapid file replacement, and cleanup after errors.
3. Confirm in browser network inspection that local media bytes and extracted frames are never transmitted.
4. Test on representative Android browsers and lower-memory devices.
5. Review and pin/update the EXIF and QR decoder dependencies; run dependency and static security checks.
6. Do not claim antivirus, malware detection, or guaranteed file safety without a separately scoped and independently validated scanning capability.

This document records current implementation boundaries and validation requirements. It does not authorize merging, public release, production changes, or changes to the YouTube API review environment.
