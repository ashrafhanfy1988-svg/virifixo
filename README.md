# VIRIFIXO 6.0 — Independent Media Verification

**Public demonstration:** https://ashrafhanfy1988-svg.github.io/virifixo/public/  
**Verification workspace:** https://ashrafhanfy1988-svg.github.io/virifixo/public/#workspace  
**Technical review guide:** https://ashrafhanfy1988-svg.github.io/virifixo/public/review-guide.html  
**Privacy policy:** https://ashrafhanfy1988-svg.github.io/virifixo/public/privacy-policy.html  
**Terms of use:** https://ashrafhanfy1988-svg.github.io/virifixo/public/terms-of-service.html  
**Source repository:** https://github.com/ashrafhanfy1988-svg/virifixo

## Product overview

VIRIFIXO is an independent media-verification and digital-media review platform. The current public demonstration provides:

- Public YouTube video and channel metadata lookup through the VIRIFIXO backend and YouTube Data API v3.
- Local image preview and available EXIF metadata inspection in the browser.
- Local video preview and five-frame extraction for visual inspection.
- A separate image-analysis report with print/PDF output.

The platform presents metadata and technical observations as supporting indicators. It does not claim that YouTube metadata or EXIF fields alone prove authenticity, identity, or credibility.

## Current component versions

- **Web application:** 6.0 (bilingual interface).
- **YouTube API backend:** 5.5 (Node.js / Express service).

The frontend and backend version labels identify separate components and do not imply that they share the same release number.

## YouTube API workflow

1. The user enters one public YouTube video URL or one public channel URL.
2. The browser sends the submitted URL to the VIRIFIXO backend.
3. The backend requests the relevant public fields using YouTube Data API v3.
4. The interface displays the fields returned by YouTube when available.

- API endpoint: `POST https://virifixo-1.onrender.com/api/verify`
- Request body: `{"type":"video"|"channel","url":"https://www.youtube.com/..."}`
- Health endpoint: `GET https://virifixo-1.onrender.com/health`
- The API key is configured server-side and must never be placed in frontend code or committed to this repository.
- The current public URL-checking workflow does not require end-user Google sign-in or OAuth authorization.
- The backend uses the documented YouTube Data API v3; it does not scrape YouTube pages.

## Local media processing

Image and video files selected for local analysis are previewed and processed in the user's browser by the current frontend. Image EXIF fields are shown only when present and readable. Five extracted video frames are samples for visual inspection, not a complete forensic examination. The current frontend does not upload those selected local media files to the VIRIFIXO backend.

## YouTube data handling

The current application processes YouTube API response data to display the requested report. The frontend does not write those response data to a database, `localStorage`, or `sessionStorage`; the report is cleared on page reload or exit and has a maximum display period of 30 days. The public YouTube report does not include a built-in complete-results download or export function. See the published Privacy Policy and Terms of Use for the user-facing disclosures.

## Compliance and project configuration

Each VIRIFIXO API client must use credentials belonging to the single Google Cloud API Project associated with that API client. Before changing production credentials, verify the API Client's project association in Google Cloud Console and confirm that the API key used by the deployed backend belongs to that same project. Keep credentials server-side and do not publish or email API keys.

## YouTube policy safeguards for future development

- Keep exactly one Google Cloud API Project associated with this API Client and use only credentials issued for that project. The currently disclosed project-number discrepancy is not considered resolved until verified in Google Cloud Console.
- Do not sell, sublicense, or otherwise provide YouTube API Services or access to API components as a standalone service without YouTube's prior written approval. Any proposed sale of VIRIFIXO concerns the independent API Client, source code, and transferable intellectual property, subject to applicable rights and agreements.
- Do not use YouTube API Data to create independent or derived scores, rankings, or metrics unless the relevant written policy approval expressly permits that use. Clearly label independent VIRIFIXO observations as VIRIFIXO-generated and not as YouTube data.
- Do not place YouTube branding imagery beside the VIRIFIXO product name or use it in a way that implies endorsement, partnership, or sponsorship. Keep required source attribution beside the specific YouTube API feature and link the official mark back to YouTube.

## Important status and limitations

- VIRIFIXO is an independent project and is not affiliated with, endorsed by, or an official partner of YouTube or Google.
- Any proposed YouTube-side button or interface integration is conceptual and requires YouTube's prior written approval and applicable technical review.
- The current demonstration is not a certified forensic tool and does not provide a definitive automated authenticity verdict.
- Roadmap concepts are not represented as implemented capabilities.

## Official policy reference

https://developers.google.com/youtube/terms/developer-policies
