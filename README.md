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

## Deployment and rate-limit evidence

- The currently deployed Render API was last independently observed reporting version `5.5`. The `5.6` server code on this development branch is proposed code only; it is not evidence of a Production deployment.
- The public interface currently labels itself version `6.0`. Frontend, development API, and deployed API version labels must be reported separately until a coordinated release is approved.
- The development rate limiter currently keys requests by the direct socket peer and deliberately ignores caller-supplied forwarding headers. This is a conservative anti-spoofing choice, but behind a reverse proxy it can group multiple visitors under one proxy address. It must not be described as verified per-user or per-client enforcement.
- Do not enable Express proxy trust or consume `X-Forwarded-For` / `CF-Connecting-IP` until the actual Render ingress topology, direct-origin reachability, and header overwrite behavior are verified. Then add tests proving spoofed client headers cannot bypass limits.
- The current in-memory limiter is process-local. It does not provide a shared quota across multiple Render instances or survive process restarts.

## Development

The `development/acquisition-readiness` branch is a separate development workspace. Changes on this branch are not production releases and must not be deployed or merged into `main` without explicit review and approval.

Run automated tests with:

```sh
npm test
```

## External policy

YouTube API Services are subject to Google's applicable developer policies:
https://developers.google.com/youtube/terms/developer-policies
