# VIRIFIXO Known Limitations and Validation Boundaries — 2 January 2027

## Critical unimplemented security engines
- No antivirus engine currently scans uploaded/local files or the Android device.
- No validated AI-generated image detector is connected to the user report.
- No validated image manipulation/compositing detector is connected.
- No deepfake video detector is connected.
- No AI audio / voice-cloning detector is connected.
- No automated account-compromise or intrusion scanner is connected.

These are capability gaps, not successful checks. The UI and exports must continue to show NOT TESTED, NOT PERFORMED, NOT SCANNED or NOT VERIFIED as appropriate.

## SafeLink limits
SafeLink analyzes URL text locally. It can identify selected patterns such as insecure HTTP, punycode labels, URL shorteners, sensitive account wording, IP-literal hosts, unusual ports, many subdomains and nested redirect parameters. It does not:
- resolve DNS or contact the destination;
- follow redirects or expand shortened URLs;
- inspect TLS certificates or page contents;
- query threat-intelligence reputation;
- download or scan files;
- detect malware in the destination.

A result of NO_OBVIOUS_FLAGS means only that the implemented text heuristics did not find a listed pattern. It does not mean safe, trusted, legitimate or malware-free. Unrecognized engine verdicts must remain INCONCLUSIVE, not be mapped to a clean result.

## QR limits
QR decoding and payload inspection happen locally. Decoding a URL does not verify the destination. No destination is opened automatically. If URL reputation and page inspection were not run, the report must say so. Unknown payloads and generic review verdicts remain inconclusive.

## Local audio preview limits (website and Android)
- The website and Android app can preview a selected local audio file and calculate a bounded local SHA-256 fingerprint when the file is within the hash limit. The website provides an independent audio report and print/PDF path.
- Audio preview is not audio analysis. No synthetic-speech, voice-cloning, splicing/edit, malware or speaker-identity detector is connected.
- Audio files do not go through the current C2PA reader. The report must keep audio authenticity and AI voice detection at NOT TESTED / NOT VERIFIED.
- Playback depends on the browser/device media codec support. This needs real-browser and physical-device testing across common formats and large files. Audio report isolation and PDF output also need visual acceptance.

## C2PA limits (Android)
- Supported formats: JPEG, PNG, WebP, MP4 and QuickTime.
- Maximum input size: 64 MiB.
- Local WebAssembly worker; the media file is not uploaded.
- Remote manifest fetching, OCSP, online signer trust and timestamp trust are disabled.
- NO_MANIFEST_FOUND does not prove originality.
- MANIFEST_VALID_TRUST_UNCHECKED means integrity checks passed but signer trust was not checked.
- MANIFEST_TRUSTED means the configured trust evaluation passed; it does not prove the depicted scene is true or that AI was not used.
- Explicit signer credential failure codes take precedence over any contradictory summary state.
- C2PA is provenance evidence, not antivirus and not AI/deepfake detection.

## File evidence limits
- SHA-256 is a fingerprint of the exact bytes selected for analysis.
- It does not prove who created the file, when it was created, whether it is benign, or whether its depicted content is authentic.
- EXIF is user-editable metadata and is not independent proof of capture time or authorship.

## Source / publisher limits
- Public YouTube metadata can identify the channel name and publication metadata returned by the API.
- Public metadata does not establish account ownership, original authorship or account security.
- Public Facebook profile/page and contact-phone searches are not performed by the current report flow and must be labelled NOT LOOKED UP, not NOT FOUND.

## Validation still required
- Physical-device validation of the latest APK on Samsung Galaxy A16.
- Real browser validation of the latest website branch, including print-to-PDF visual review.
- Independent accuracy benchmarks for every future AI/media detector.
- Malware test corpus coverage (including clean samples, EICAR test file where appropriate, packed samples and false-positive review) before antivirus claims.
- Full privacy and data-isolation checks across consecutive scans and all report types.
- Regression testing of Arabic RTL and English LTR in both website and Android.
- No product-wide security or authenticity guarantee may be stated until these gates are completed.

## Release restrictions
All work remains on the dedicated engineering branches. No merge to `main`, production deployment, YouTube API / Google Cloud settings change, paid service, external upload of user files or company communication is authorized.
