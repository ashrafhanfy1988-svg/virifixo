# QR Shield 0.1 — Browser-local prototype

## Scope
- Accept one user-selected image (maximum 8 MB).
- Decode QR codes locally in the browser using the Barcode Detection API.
- Read JPEG, PNG, or WebP dimensions from bounded file-header bytes before bitmap decoding; reject invalid or over-20-megapixel dimensions before pixel decoding.
- Display decoded content as inert text; never navigate to it automatically.
- For HTTP/HTTPS values only, offer an explicit user action to pass the text to SafeLink for URL-structure analysis.
- Do not upload the selected image to the VIRIFIXO server.

## Security and privacy boundaries
- No camera access in this increment.
- No automatic link opening, redirects, or downloads.
- No claim that a decoded QR destination is safe.
- QR payloads may contain non-URL text; display them as text only.
- Local decoding depends on browser support for BarcodeDetector and createImageBitmap. Unsupported browsers receive a clear compatibility message.
- SafeLink handoff submits the decoded URL text to the existing VIRIFIXO SafeLink endpoint; users should not submit private or token-bearing URLs.

## Limitations
- Header-based dimension preflight now rejects invalid or over-20-megapixel JPEG, PNG, and WebP images before createImageBitmap is called. This reduces exposure to oversized pixel allocations but is not a complete defense against every decoder vulnerability or malformed-file resource-exhaustion technique; production use still requires real-browser testing and resource-isolated decoding.
- QR decoding is not malware scanning.
- The decoded URL is assessed only by the current SafeLink heuristics; redirect destinations and external reputation are not checked.
- Barcode Detection API availability varies by browser and platform.
- This is a development-branch prototype, not a production security guarantee.

## Automated validation
- Node-based interaction tests verify inert display of decoded content, no automatic navigation, explicit SafeLink handoff, oversized-file rejection, pre-decode rejection of over-20-megapixel images, malformed-header fail-closed behavior, JPEG and WebP VP8X dimension parsing, and unsupported-browser handling.
- These tests use a simulated browser environment and do not replace manual tests on actual desktop and mobile browsers.

## Validation plan
- Test supported and unsupported browsers.
- Validate JPEG, PNG, and WebP dimension parsing against real images, including progressive JPEG and WebP VP8/VP8L/VP8X samples.
- Test no QR, one QR, multiple QR codes, non-URL payloads, malformed images, oversized files, and images above the pixel limit.
- Confirm no automatic navigation and no image upload in browser network inspection.
- Confirm SafeLink handoff occurs only after an explicit click.
