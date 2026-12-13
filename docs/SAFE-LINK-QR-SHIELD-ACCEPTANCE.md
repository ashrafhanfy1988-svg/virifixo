# SafeLink and QR Shield — staging acceptance record

**Scope:** review-only integration on top of the hardened Staging baseline. This document describes the prototype and automated evidence; it is not a production certification.

## SafeLink

- Accepts a URL for structural and heuristic analysis only.
- Does not fetch the submitted destination, follow redirects, download page content, execute scripts, or call an external reputation/threat-intelligence provider.
- Redacts sensitive query and fragment parameters from normalized output and flags shortened links, suspicious download paths, brand impersonation, punycode/homograph indicators, and other limited patterns.
- Uses a separate in-memory rate-limit budget from YouTube verification.
- A low-indicator result is not a safety guarantee and is not a malware scan.

## QR Shield

- Decodes selected QR images locally in the browser using the native Barcode Detection API where supported.
- Does not use the camera, upload the selected image, transmit decoded QR payloads, or open destination links.
- Allows individual review of up to 20 distinct decoded codes per image; image size and payload lengths are bounded.
- Browser support for native QR decoding varies. If unavailable, users may paste text decoded separately.
- Sensitive values such as session IDs and OAuth tokens are redacted from analysis output.

## Privacy and local-media boundaries

- The privacy policy now describes SafeLink URL transmission to the VIRIFIXO API and local-only QR image/payload handling.
- The local-media no-upload source test allows only explicit YouTube metadata and explicit SafeLink analysis requests. It rejects common browser upload primitives and ensures selected media bytes are not included in those requests.
- The SafeLink API receives only the sanitized URL prepared by the frontend privacy helper.

## Automated verification

- GitHub Actions run [#48958967987](https://github.com/ashrafhanfy1988-svg/virifixo/actions/runs/48958967987) completed on Node.js 24: **100 tests passed, 0 failed, 0 skipped**.
- JavaScript syntax checks passed for `server.js`, `lib/safelink.js`, `public/app.js`, and `public/qr-shield.js`.
- This CI run is local/automated evidence. Hosted browser behavior, native Barcode Detection support across browsers, and a live Staging API origin remain separate acceptance items.

## Release gate

This integration remains Draft and unmerged. No Production Render service, API key, Cloudflare account setting, public GitHub Pages site, or YouTube review communication was changed.


## Current CI confirmation

The clean-install validation workflow on Node.js 24 completed successfully in [GitHub Actions run #48959027468](https://github.com/ashrafhanfy1988-svg/virifixo/actions/runs/48959027468): `npm ci`, production dependency audit (**0 vulnerabilities**), **100 tests passed, 0 failed, 0 skipped**, and JavaScript syntax checks all passed. This run tested the integrated application and test sources; the subsequent documentation-only update does not alter those sources.
