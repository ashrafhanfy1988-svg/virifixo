# Official Document & Immigration Photo Verification

**Status: foundation only — not yet integrated into the web or Android user interfaces.**

This shared module establishes a conservative, evidence-first contract for reviewing document-photo files. It is not an identity-document authenticator, forgery detector, biometric matcher, or official approval service.

## Current behavior

- Accepts JPEG, PNG and WebP image files up to 20 MB.
- Records supplied image dimensions without claiming compliance when no sourced profile exists.
- Reports selected EXIF fields as observations only; metadata can be edited or removed. Exact GPS coordinates are withheld from report evidence.\n- Treats browser-reported MIME type as preliminary; file-signature validation is not yet implemented.
- Provides a bounded SHA-256 helper for exact-byte identification.
- Produces structured checks with explicit NOT_TESTED, NOT_VERIFIED, MEASURED_ONLY and OBSERVED_NOT_VERIFIED states.
- Starts with an empty official-profile registry. No country-specific photo requirement is assumed.

## Official profile admission requirements

A profile must not be added until the source is verified and recorded with:
- country code and issuing authority;
- exact document / application photo type;
- source URL and authority title;
- source publication or effective date, plus verification date;
- required dimensions, ratio, file type/size and other explicitly published criteria;
- a review owner and a revalidation date.

Do not treat third-party blogs, generic photo conventions or AI-generated summaries as official requirements. If a rule is unclear, mark it unavailable and direct the applicant to the issuing authority.

## Integration contract

The browser or Android adapter must decode dimensions locally and pass only the selected image's dimensions and supported metadata into buildReport. Do not upload document images, EXIF, face crops or identity numbers by default. Any future server-side analysis requires a separate explicit consent and privacy review.

The UI must show the practical result and next action first, and keep technical observations expandable. Arabic RTL and English must both preserve the distinction between measured, verified, unavailable and not tested.

## Explicit non-goals

No passport-chip validation, MRZ verification, hologram / security-feature inspection, face matching, liveness, OCR-based identity extraction, sanctions screening, government-database lookup, malware scan or AI/deepfake detector is implemented here.
