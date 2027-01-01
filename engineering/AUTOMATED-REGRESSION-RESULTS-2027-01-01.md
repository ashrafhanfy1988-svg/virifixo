# Automated Regression Suite Results — 2027-01-01

## CI result
Workflow: https://github.com/ashrafhanfy1988-svg/virifixo/actions/runs/53162606483
Branch commit under test: `c10a39b4744534d3f00a882930312a3b9afe24be`
Command: `npm test --prefix mobile`
Result: **97 tests passed, 0 failed**.

## Coverage observed in the CI log
- Native bridge contract: share, document save, PDF print entry points; idempotent bridge installation.
- Report first screen: seven user-facing evidence categories; honest unknown states; result-driven status colors.
- Report scope: YouTube public metadata limitations, source ownership limits, separate local image/video content, and no unsupported malware/AI claims.
- Report lifecycle: clearing unrelated categories on new checks; scan-start/completion/report-created/PDF-export timestamps; local timezone formatting.
- Report actions remain available outside collapsed evidence details.
- SafeLink and QR Shield: private/reserved IPv4/IPv6 rejection, suspicious URL indicators, nested redirects, look-alike domains, sensitive query redaction, bounded inputs, local-only processing and no destination opening.
- QR image decoder: MIME/byte/dimension limits, cleanup/fail-closed paths and bundled local jsQR fallback.
- QR/SafeLink bridge: fail-closed behavior, severity precedence, independent results, external reputation explicitly NOT_CONNECTED.
- Shared links: routing of YouTube, Shorts, youtu.be, Reels and other social URLs without opening them.
- YouTube URL parser regression tests and JPEG EXIF parser regression tests.
- Android generated manifest/share receiver checks and native build integration validations.

## Important limits
The 97 tests are automated Node.js unit and source-contract tests. They do not constitute full UI automation or physical-device acceptance. In particular:
- They do not prove that a human user can complete the full report flow on a physical phone for each input type.
- Native PDF bridge contract/source assertions do not prove that Android's print UI saved a valid PDF file or that the PDF reopens and paginates correctly.
- Static bilingual label checks do not prove every Arabic/English screen renders without clipping or RTL/LTR defects.
- The exact 1.2.3 APK has not been installed and tested on the user's Samsung Galaxy A16. Earlier 1.2.0 user tests remain specific to that earlier build.

## Release decision
CI and APK packaging acceptance passed. Physical-device 1.2.3, PDF save/reopen, bilingual visual acceptance, and published website/app parity remain open before company-facing readiness can be claimed.
