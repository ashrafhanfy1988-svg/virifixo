# VIRIFIXO 5.6 — Staging and release checklist

This checklist applies to the `review/youtube-api-hardening` branch and PR #6.
It is a preparation document only. It does not authorize merging, changing the production Render service, or publishing the GitHub Pages site.

## Current verified state

- Isolated GitHub Actions integration test: passed.
- Test environment: Node.js 20, no YouTube API key, no outbound YouTube API call.
- Production `main` branch: unchanged by this review branch.
- Production Render service: not changed.
- Public GitHub Pages site: not changed.
- Live YouTube API and live Render tests: not yet performed.

## Before any staging test

1. Confirm the owner approves a separate staging service or another isolated test environment.
2. Confirm the environment will not replace or redeploy the production Render service.
3. Configure the staging service from branch `review/youtube-api-hardening`, with the repository's normal Node start command.
4. Add `YOUTUBE_API_KEY` only through the hosting provider's secret/environment-variable interface. Never paste it into a ticket, commit, URL, browser console, or log.
5. Keep staging access limited and use only public test video/channel URLs.
6. Confirm the service is configured for one instance during the in-memory rate-limit test. Multiple instances require a shared rate-limit store. Keep `TRUST_PROXY_HOPS` unset (the application defaults to zero trusted hops) unless the complete ingress topology and forwarding-header sanitization have been verified.

## Android-origin verification

- The isolated API integration test now includes `https://localhost` in its explicit `CORS_ALLOWED_ORIGINS` fixture.
- The test must verify HTTPS localhost preflight succeeds and `http://localhost` plus unrelated origins are rejected.
- This is a configuration/test change only; it does not modify Render environment variables or deploy any service.

## Staging verification sequence

1. Open `/` and confirm service name, API version `5.6`, and `configured: true`. Do not expose the key.
2. Open `/health` and confirm HTTP 200 and `ok: true`.
3. Submit one known-public YouTube video URL through the VIRIFIXO interface.
4. Submit one known-public YouTube channel URL through the interface.
5. Confirm unavailable/private/deleted resources return a clear response and do not produce a false verification claim.
6. Confirm quota/rate-limit errors are shown as safe, understandable messages.
7. Confirm the browser network response contains no API key.
8. Confirm application logs do not contain API keys, full upstream URLs, or raw upstream exception messages.
9. Confirm the public interface and local image/video analysis still work as expected.
10. Confirm the rate limit returns HTTP 429 with `Retry-After` after 30 requests from the same client within 15 minutes. Do this only in staging.

## Release gate

Do not merge PR #6 or deploy production until all of the following are explicitly reviewed:

- Isolated CI checks pass.
- Staging root and health checks pass.
- Live public video and channel checks pass.
- No API key or sensitive request data appears in browser output or logs.
- Rate-limit behavior is acceptable for the expected user traffic.
- The owner reviews the final PR diff and explicitly approves merging and production deployment.

## Rollback

If a staging test fails, stop staging traffic and inspect the staging logs without exposing secrets. Production remains unaffected because this checklist does not change the production service.

If a later, separately approved production release fails, redeploy the last known-good production commit through the hosting provider's deployment controls. Do not delete or rotate the API key as a first response unless there is evidence it was exposed.

## Known limitation

The current rate limiter is in-memory and per application instance. It is suitable only as a lightweight single-instance demo safeguard. A multi-instance deployment needs a shared store (for example Redis) and a separately reviewed implementation.
