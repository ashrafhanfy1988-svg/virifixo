# VIRIFIXO Verification Capability Matrix — 2 January 2027

## Status vocabulary
- **Implemented and CI-tested** means the code path and regression contract passed automated tests. It does not imply an independent accuracy benchmark or physical-device acceptance.
- **Local heuristic** means the submitted text or bytes are analyzed locally using bounded rules; this is not a full security scan.
- **Not integrated / not tested** means no engine produced a result. The report must preserve that status and must not imply safety or authenticity.

## User-facing capability matrix

| Check | Website preview | Android 1.2.3 engineering branch | Evidence / scope | Important limit |
|---|---|---|---|---|
| Public YouTube metadata | Server-side YouTube Data API v3 integration already exists | Server-side YouTube Data API v3 integration | Public video/channel fields returned by the API | Does not scan video/audio, prove ownership, or detect manipulation. No API or Google Cloud settings were changed in this work. |
| SafeLink / phishing indicators | Local URL text analyzer | Local URL text analyzer | HTTP vs HTTPS, punycode, known shorteners, suspicious wording, IP literal, unusual port, nested redirect parameters; no redirect followed | No DNS, reputation, certificate, page-content, antivirus or malware scan. A clean heuristic result is not a safety guarantee. |
| QR Shield | Local QR payload analysis / decoder | Local QR payload analysis / bundled QR decoder | Decoded payload type and bounded indicators; no automatic destination opening | QR URL reputation is not checked. Unknown or review outcomes remain inconclusive. Sensitive tokens/passwords are not copied to report evidence. |
| Local file SHA-256 | Browser Web Crypto utility, up to 100 MiB | Local SHA-256 path, bounded by app implementation | Fingerprint of exact selected file bytes | Identifies bytes only; proves neither authorship, safety nor authenticity. |
| Image metadata / EXIF | JPEG EXIF review and image preview | JPEG EXIF parser and image preview | Readable embedded metadata | Metadata is untrusted and can be absent, edited or forged. It is not an AI/manipulation detector. |
| Video metadata / preview | Independent video evidence report, preview and local SHA-256 | Local video preview and local SHA-256 | Selected file bytes and supported media properties | No frame extraction, deepfake detection or audio-stream analysis. |\n| Local audio preview / report | Separate local audio preview, SHA-256 evidence and print/PDF report | Local audio preview and local SHA-256 with audio-only report | Selected audio bytes; explicit NOT TESTED speech/voice, edit, malware and speaker-authenticity outcomes; reports isolated from image/video/YouTube checks | No AI voice-cloning detector, audio splice detector, malware scan or speaker identification. Playback depends on browser/Android codec support. |
| C2PA provenance | Not connected in the website report | Local CAI C2PA Web SDK 0.17.5 with bundled worker and WebAssembly | JPEG, PNG, WebP, MP4 and QuickTime; max 64 MiB; manifest integrity states | Remote manifest fetch, online trust, timestamp trust and OCSP are disabled. Absence is reported as NO_EMBEDDED_MANIFEST_FOUND; remote manifests are not queried. Audio is not a supported C2PA input. A trusted signature does not prove scene truth or absence of AI. |
| Antivirus / malware | Not integrated | Not integrated | Report explicitly states NOT PERFORMED / NOT SCANNED | No claim that a file or device is virus-free. |
| AI image generation / manipulation | Not integrated | Not integrated | Report explicitly states NOT TESTED / NOT VERIFIED | No validated detector or accuracy benchmark is connected. |
| Deepfake video | Not integrated | Not integrated | Report explicitly states NOT TESTED / NOT VERIFIED | No validated video detector is connected. |
| AI audio / voice cloning | Not integrated | Not integrated | Report explicitly states NOT TESTED / NOT VERIFIED | No validated audio detector is connected. |
| Account/device compromise | Guided user review only | Guided user review only | Practical account-security guidance | No account, session, device or network inspection; no attacker attribution. |
| Source identity | Public YouTube metadata where available | Public YouTube metadata where available | Publisher/channel name and publication date when returned | Does not prove account ownership or original authorship. Unsearched Facebook/contact fields are explicitly labelled not looked up. |
| PDF / report export | Browser print-to-PDF route in supported report flows | Android print screen with Save as PDF | User-visible report and timestamped export flow | Latest branch/device visual PDF review remains outstanding. |

## Android build evidence
- Package ID: `com.virifixo.mobile.safetytest`
- App label: `VIRIFIXO`
- Engineering version: `1.2.3`
- Version code: `6`
- The latest successful build at code commit `022ef637f9a2ee23236050c8c9d36cc4ceea0391` measured 8,652,125 bytes and includes the local C2PA SDK, worker, WASM, QR decoder, verification registry, local audio preview/report and DEX.
- APK SHA-256: `39f294bea95aabda947908ca7d7ccc54fcfb3bb757f956192d57b6d83882f47f`.
- CI verified package identity, versionCode 6 / versionName 1.2.3, and that the APK signer certificate matched the configured persistent keystore certificate.
- The latest artifact includes fail-closed SafeLink mapping for unknown verdicts, C2PA embedded provenance evidence/timestamps, and audio-only preview/report. CI run https://github.com/ashrafhanfy1988-svg/virifixo/actions/runs/53293791833 completed successfully; physical-device installation and acceptance remain outstanding.

## Release gates still open
1. Install and test the latest engineering APK on the Samsung Galaxy A16, including C2PA sample files, QR, SafeLink, audio playback/report, report isolation, Arabic/English and PDF output.
2. Install and exercise that APK on the Samsung Galaxy A16; check C2PA sample files, QR, SafeLink, report isolation, Arabic/English and PDF output.
3. Run the latest website branch in a real browser and inspect image/video report, print/PDF and report isolation. Android audio preview/report still needs physical-device codec and PDF acceptance.
4. Add validated, locally runnable antivirus and AI image/video/audio engines only when their provenance, model licensing, privacy and accuracy can be substantiated.
5. Run independent false-positive / false-negative benchmark sets before describing any AI detector as validated.
6. Keep all unintegrated checks explicitly NOT TESTED. No production merge or deployment is authorized by this document.
