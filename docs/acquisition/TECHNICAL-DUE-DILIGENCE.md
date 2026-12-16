# VIRIFIXO — Technical Due-Diligence Overview

**Snapshot:** 16 December 2026  
**Status:** Internal acquisition preparation. This is a factual description of the current product and isolated development work, not a claim of buyer interest or external endorsement.

## 1. Product summary

VIRIFIXO is an independent media-verification utility. Its current working flow retrieves public YouTube video/channel metadata through YouTube Data API v3 and provides local browser-based inspection of selected image/video files. The product presents observations and supporting indicators; it does not make a definitive truth, authenticity, or manipulation determination.

The public presentation is bilingual (Arabic and English). The GitHub Pages presentation is labelled **VIRIFIXO 6.0** while the current public demo engine and Render API are labelled **5.5**. These are different layers and should not be conflated.

## 2. What a reviewer can test today

### Public web application

Entry point: https://ashrafhanfy1988-svg.github.io/virifixo/public/

- Submit one public YouTube video URL or channel URL for metadata lookup.
- Video results can include video ID, title, channel title and ID, thumbnail, description, public view/like/comment counts when returned, duration, publication date, and source attribution.
- Channel results can include channel ID/title, description, thumbnail, public subscriber count when visible, video count, total views, and channel creation date.
- The page explains that public metadata does not prove the authenticity of a video or channel.
- Image files are inspected in the browser. EXIF fields are displayed when present and readable.
- Video files can be previewed locally and sampled at five points across the duration.
- The current public frontend does not upload the selected image/video bytes to the VIRIFIXO API.

### Backend API

- Host: Render service `virifixo-1.onrender.com`.
- Runtime: Node.js (repository requires Node >=20).
- Framework: Express 4.21.2.
- Current public backend version: 5.5.
- `GET /health` reports whether the server-side YouTube API key is configured.
- `POST /api/verify` accepts a JSON body with `type` (`video` or `channel`) and a public YouTube URL.
- The backend uses YouTube Data API v3; the current source does not scrape YouTube pages.
- The YouTube API key is held server-side in the Render environment and is not embedded in the browser or Android package.

### Android preview

The Android work is kept on separate draft branches and is not a public Play Store release.

- The connected API Preview uses the same server-side `/api/verify` workflow.
- The owner reported successful YouTube metadata retrieval and separate YouTube playback on a Samsung Galaxy A16 on 14–15 December 2026.
- The owner also reported that three installed VIRIFIXO app variants opened and worked. The exact installed APK hash was not captured at the time, so this result must remain labelled owner-reported and must not be attributed to a particular CI artifact.
- The Android preview contains local image/EXIF and five-frame video sampling workflows.
- A separate draft Android branch adds local SafeLink URL-text indicators and QR Shield text/image handling. This branch is not part of the public website or production API. Physical-device tests for SafeLink and QR image decoding remain outstanding.

## 3. Architecture and data flow

```text
Browser / Android WebView
        |
        | HTTPS JSON request: type + public YouTube URL
        v
Render Node.js / Express API
        |
        | server-side API key
        v
YouTube Data API v3
        |
        v
Structured public metadata returned to the client

Selected image/video files
        |
        v
Local browser/WebView processing
(EXIF reading, preview, five-frame sampling)
        |
        v
No media-file upload in the current frontend flow
```

The public frontend is hosted on GitHub Pages. The API is hosted separately on Render. The current public application does not provide user accounts, an organization database, persistent case storage, subscriptions, or payment processing.

## 4. Security and privacy controls currently visible in source

- The YouTube API key is server-side; no key is bundled in the frontend or Android app.
- CORS is restricted to the GitHub Pages origin and the HTTPS Capacitor WebView origin `https://localhost`.
- Express JSON parsing is limited to 10 KB.
- The API sets security-related response headers including `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy`, and `Cache-Control: no-store`.
- The frontend does not send selected local image/video bytes to the verification endpoint.
- The public privacy page describes the current no-account/no-persistent-result-storage model and notes that hosting providers may retain technical logs under their own policies.

**Important distinction:** the current public `main` backend still constructs the Google API request with the key in the server-to-server query string. An isolated draft hardening PR proposes moving it to the `X-Goog-Api-Key` header, rejecting redirects, and normalizing upstream errors. That proposal has passed its isolated automated test suite but has not been merged or deployed.

**Open security work:**
- Per-client rate limiting has not been enabled. The Render ingress/client-address trust chain and instance topology must be verified before implementing it safely.
- No independent penetration test or external security certification is claimed.
- No malware scanning or antivirus engine is present in the current product.
- No enterprise SSO, tenant isolation, immutable audit store, or encrypted evidence vault is present.

## 5. Security-preview features: SafeLink and QR Shield

These are isolated Android preview features, not current production security services.

### SafeLink

- Examines URL text locally for indicators such as insecure HTTP, known shortening services, punycode labels, suspicious wording, IP-literal hosts, and redirect-style parameters.
- Does not resolve DNS, open the URL, follow redirects, fetch page content, query a reputation provider, or send the submitted URL to a server.
- A low indicator score does not prove safety; a high score does not prove fraud.

### QR Shield

- Reviews pasted QR text locally.
- Can identify web URLs, non-web action schemes, contact cards, Wi-Fi configuration payloads, and selected suspicious URL patterns.
- QR image decoding depends on the Android WebView's Barcode Detection support. If unavailable, the app must report that limitation and allow pasted QR text as an alternative.
- Does not automatically open decoded links or upload QR image/payload data.
- QR Shield and SafeLink are heuristic review aids, not antivirus or malware detection.

The latest draft branch adds expanded private/special-purpose address tests and QR secret-redaction tests. Those changes require a fresh successful CI run and physical Galaxy A16 acceptance before being described as verified.

## 6. Explicit non-claims

The current product does **not** claim to provide:
- definitive deepfake or AI-manipulation detection;
- proof that a video/image is authentic or false;
- discovery of the first/original publication across the internet;
- universal reverse-image or source tracing;
- antivirus, malware scanning, or guaranteed phishing detection;
- legal chain of custody or court-admissible evidence by default;
- persistent case management, enterprise multi-tenancy, SSO, or immutable audit storage;
- subscriptions, billing, Google Play publication, or a production Android release;
- official YouTube/Google integration, endorsement, or partnership.

The Evidence Vault, advanced forensic detectors, reputation/threat-intelligence integrations, and enterprise workflow APIs are proposed roadmap items only.

## 7. Known technical gaps and due-diligence questions

1. **API hardening:** review and accept the isolated backend hardening PR; do not deploy it during the YouTube review without separate approval.
2. **Abuse controls:** verify Render proxy headers, client identity, and instance topology before selecting a rate-limiting design.
3. **Dependency security:** run a fresh dependency audit and review third-party licenses before buyer handoff.
4. **Operational reliability:** repeat health and real API checks, record cold-start latency, upstream quota behavior, and error rates.
5. **Android signing:** a persistent internal debug signing setup is prepared, but repository signing secrets must be configured before an update-compatible test build can be guaranteed. No release-signed Play Store artifact exists.
6. **Device acceptance:** repeat YouTube video/channel, playback, Arabic/English, offline, media, SafeLink, and QR tests on the exact APK hash selected for evaluation.
7. **IP and legal review:** verify authorship, assignment, third-party library licenses, branding rights, and any transfer restrictions before a sale agreement.

## 8. Acquisition proposition

The preferred transaction objective is a full acquisition/transfer of the VIRIFIXO project and transferable intellectual property. A strategic partnership or product integration may be considered if proposed by a prospective buyer. This is not an investment round and no buyer interest is implied.

Potential evaluation audiences include Google/YouTube, OpenAI, Microsoft, Meta, Adobe, and relevant media, cybersecurity, and intelligence technology organizations. No new outreach or offer is authorized by this document.

A buyer should evaluate the working public demo and source code first, then inspect the isolated preview branches and test evidence. Proposed roadmap features must remain clearly separated from delivered functionality.
