# VIRIFIXO YouTube Reviewer Preflight Audit
**Audit date:** 15 December 2026  
**Scope:** Read-only review of the current `main` branch public demo and its linked reviewer/policy pages, plus an isolated correction to the reviewer guide.  
**Deployment status:** No production files changed. The correction is on a draft branch only; it is not merged or published.

## Confirmed from source on `main`

1. **YouTube request path:** the public page submits one validated public YouTube URL to the VIRIFIXO backend `/api/verify`; the backend calls YouTube Data API v3. The API key is read from the server environment variable `YOUTUBE_API_KEY`, not from the browser page.
2. **User-facing policy acknowledgement:** the public workspace links to the privacy policy and terms and includes an explicit consent checkbox before starting a YouTube check.
3. **Data retention controls:** the public page keeps the displayed YouTube report in the active page, uses an in-memory creation timestamp, and clears the report display after the 30-day maximum age. Source inspection found no `localStorage` or `sessionStorage` use in the public page.
4. **No YouTube result export:** source inspection found no YouTube report download/export control. The separate image-report print function must not be described as a YouTube-results export feature.
5. **Privacy disclosures:** the published privacy policy describes submitted YouTube URLs, returned public metadata, infrastructure logs, the no-persistent-storage position, the 30-day display limit, cookie behavior, deletion/contact requests, and the fact that the URL-check workflow does not use Google OAuth. The terms page links the privacy policy and provides the project contact email.
6. **Independence:** the public policy and terms state that VIRIFIXO is independent and is not affiliated with, endorsed by, or an official YouTube/Google product.

## Critical correction prepared in this draft

The current `main` version of `public/review-guide.html` incorrectly states that the active YouTube API client is configured under project number `759531334926`. The project clarification previously sent to YouTube identifies `251910375932` as the project containing the only active VIRIFIXO API key; `759531334926` is a separate management project.

This draft updates the reviewer guide to state that distinction and that the key remains server-side. **Until this draft is reviewed and deliberately published, do not send or rely on the currently published review guide as evidence of the active project/key mapping.** The correction has not been merged or deployed.

## Remaining evidence required before claiming full readiness

- Reconfirm the active Render service configuration and Google Cloud key restriction/project association in the provider consoles; source code alone cannot prove deployed secret values.
- Open the live public demo and verify the privacy/terms links, consent gating, video check, and channel check in a real browser.
- Capture a fresh successful API response and confirm displayed source attribution and limitation text.
- Verify actual runtime behavior for the 30-day clearing mechanism and inspect the live service's logging/retention settings; source inspection does not prove provider log retention.
- Confirm the reviewer guide and policy pages served publicly match the intended reviewed commit.
- For Android, keep the app explicitly separate from the current YouTube review unless YouTube asks to evaluate it. CI APK success is not physical-device acceptance. The APK's SafeLink endpoint is not deployed to production; do not test it against the production service.
- Keep SafeLink/QR Shield described as separate prototypes, not current YouTube API-review functionality. They are not antivirus or malware-scanning products.

## Guardrails

No merge, deployment, API-key change, public website change, email to YouTube, or submission was performed by this audit. No claim of YouTube approval or guaranteed acceptance is made.