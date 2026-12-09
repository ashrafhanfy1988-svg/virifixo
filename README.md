# VIRIFIXO

**Frontend:** 6.0 (public interface label)  
**Render API:** 5.5 (server version reported by the current API code)

VIRIFIXO is an independent media-verification support platform. It is not affiliated with, endorsed by, or an official partner of YouTube or Google.

- Public workspace: https://ashrafhanfy1988-svg.github.io/virifixo/public/
- Privacy policy: https://ashrafhanfy1988-svg.github.io/virifixo/public/privacy-policy.html
- Terms of service: https://ashrafhanfy1988-svg.github.io/virifixo/public/terms-of-service.html

## Current frontend capabilities

- Public YouTube video and channel metadata lookup through the Render API.
- Local image preview and EXIF metadata inspection in the browser.
- Local video preview and five-frame extraction in the browser.
- The current local media-analysis interface processes selected files in the browser; it does not upload those files through that feature.

## Render API

- Base URL: https://virifixo-1.onrender.com
- Health: `GET /health`
- Verify: `POST /api/verify` with JSON body `{"type":"video"|"channel","url":"https://..." }`
- Uses YouTube Data API v3; the current server code does not scrape YouTube pages.
- Required environment variable: `YOUTUBE_API_KEY`. Configure it in the Render service environment. Never place the key in frontend code, source control, issue comments, or documentation.
- Supported channel URL formats: `/@handle`, `/channel/UC...`, and `/user/username`.
- Custom `/c/...` channel URLs are not resolved by the current implementation.
- `/health` reports HTTP 503 when the API key is not configured.
- The public verification endpoint has a best-effort process-local limit of 60 requests per IP per 10 minutes to reduce accidental or automated consumption of the shared YouTube API quota. It resets on server restart and is not shared across multiple instances; production deployment should use a shared rate-limit store and monitoring.

## Development

The `development/acquisition-readiness` branch is a separate development workspace. Changes on this branch are not production releases and must not be deployed or merged into `main` without explicit review and approval.

Run automated tests with:

```sh
npm test
```

## External policy

YouTube API Services are subject to Google's applicable developer policies:
https://developers.google.com/youtube/terms/developer-policies

## Verification Launcher and CyberShield prototypes (development branch only)

- The bilingual Verification Launcher offers four entry choices: public YouTube video URL, public YouTube channel URL, image file, and video file. It routes into existing tools; it does not add new media-detection capability or create a YouTube-side integration.
- QR Shield decodes a selected QR image locally in a supported browser, displays the payload as inert text, and never opens it automatically. An explicit action can pass an HTTP/HTTPS URL to SafeLink.

### SafeLink prototype

The `feature/cybershield-safelink` branch contains an isolated first SafeLink increment:
- `POST /api/safelink/analyze` performs local URL-string analysis only.
- It does not open URLs, resolve DNS, follow redirects, fetch page content, or call external reputation services.
- Local/private destinations and non-HTTP(S) schemes are rejected.
- Basic in-memory request throttling is applied to SafeLink (30 requests per IP per 10 minutes) and YouTube verification (60 requests per IP per 10 minutes); both are best-effort per server process and are not substitutes for a shared production rate-limit store.
- Additional heuristics flag video/player-update lures, executable download paths, and possible impersonation of selected major brands.
- Results are heuristic indicators, not a guarantee that a URL is safe or malicious.
- Automated interaction tests cover launcher routing and QR Shield's explicit handoff, inert text display, file-size rejection, and unsupported-browser behavior. Manual desktop/mobile browser validation remains outstanding.
- External reputation-provider integration is not connected; commercial terms and privacy implications must be reviewed before selection.

Run `npm test` to execute the SafeLink unit tests. This prototype is not deployed and must not be merged into `main` without explicit approval.
