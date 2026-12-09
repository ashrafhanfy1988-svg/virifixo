# QR Shield 0.1 — Browser-local prototype

## Scope
- Accept one user-selected image (maximum 8 MB).
- Decode QR codes locally in the browser using the Barcode Detection API.
- Enforce a 20-megapixel decoded-image limit.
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
- The 20-megapixel check currently occurs after the browser creates the image bitmap. The 8 MB file-size cap helps limit input size but is not a guaranteed pre-decode memory-exhaustion defense for crafted compressed images. Before production use, add a safe image-dimension preflight and consider isolated decoding with resource limits.
- QR decoding is not malware scanning.
- The decoded URL is assessed only by the current SafeLink heuristics; redirect destinations and external reputation are not checked.
- Barcode Detection API availability varies by browser and platform.
- This is a development-branch prototype, not a production security guarantee.

## Automated validation
- Node-based interaction tests verify inert display of decoded content, no automatic navigation, explicit SafeLink handoff, oversized-file rejection, and unsupported-browser handling.
- These tests use a simulated browser environment and do not replace manual tests on actual desktop and mobile browsers.

## Validation plan
- Test supported and unsupported browsers.
- Test no QR, one QR, multiple QR codes, non-URL payloads, malformed images, oversized files, and images above the pixel limit.
- Confirm no automatic navigation and no image upload in browser network inspection.
- Confirm SafeLink handoff occurs only after an explicit click.
