# VIRIFIXO isolated Render Staging

## Purpose and safety boundary

This Blueprint defines a separate Render web service named `virifixo-staging`, pinned to `integration/unified-staging-rate-limit-review`. It does not change the existing `virifixo-1` Production service, its environment, its API key, or the public GitHub Pages site.

The Blueprint deliberately sets `autoDeployTrigger: off`. Creating the service does not make every subsequent branch push deploy automatically; deploy the reviewed commit manually from the Staging service's Render dashboard.

The service is configured without `YOUTUBE_API_KEY`. Do not copy the Production key into Staging. Until a separately approved Staging-only YouTube key is added through the Render dashboard, YouTube verification should return a controlled configuration error. SafeLink and rate-limit smoke tests can still be run.

## Create the service

1. Open the Render dashboard and choose **New → Blueprint**.
2. Connect the existing GitHub repository `ashrafhanfy1988-svg/virifixo`.
3. Select branch `integration/unified-staging-rate-limit-review` and use the repository-root `render.yaml`.
4. Review the proposed resource. It must create only `virifixo-staging` on the Free plan in Oregon. Do not select, update, or replace `virifixo-1`.
5. Confirm the Blueprint creation. Render will provision a separate service. Check its service name and branch before any manual deploy.

Render's Blueprint documentation: https://render.com/docs/blueprint-spec

## Initial configuration

The Blueprint sets:
- `VIRIFIXO_ENVIRONMENT=staging`
- `TRUST_PROXY_HOPS=0` (conservative until the actual forwarding chain is verified)
- `VIRIFIXO_RATE_MAX_BUCKETS=5000`
- No `YOUTUBE_API_KEY`
- No `STAGING_ALLOWED_ORIGIN` yet; browser CORS therefore fails closed until the dedicated Staging frontend origin is known and explicitly added.

The health check uses `/`, not `/health`, because this API intentionally reports `/health` as unavailable when the YouTube API key is absent. The root route can establish that the process is running without pretending YouTube is configured.

## First live smoke tests

After the Render deploy completes, substitute the new Staging service hostname:

```sh
curl -i https://<STAGING-HOST>.onrender.com/
curl -i https://<STAGING-HOST>.onrender.com/health
curl -i -X POST https://<STAGING-HOST>.onrender.com/api/verify \
  -H 'Content-Type: application/json' \
  --data '{"type":"video","url":"https://www.youtube.com/watch?v=dQw4w9WgXcQ"}'
curl -i -X POST https://<STAGING-HOST>.onrender.com/api/safelink/analyze \
  -H 'Content-Type: application/json' \
  --data '{"url":"https://example.com"}'
```

Expected initial behavior:
- `/`: HTTP 200, reports staging API version and `configured:false`.
- `/health`: HTTP 503 because no Staging YouTube key has been installed.
- `/api/verify`: controlled HTTP 503; no Production credential is used.
- SafeLink: application-level result; verify its returned status and logs before acceptance.

Do not send production user data or sensitive URLs to Staging.

## Important proxy/rate-limit acceptance gate

The initial Staging setting `TRUST_PROXY_HOPS=0` intentionally ignores forwarded client-IP headers. On Render, inbound traffic passes through proxy infrastructure; therefore the socket peer can represent a shared proxy rather than an individual visitor. With the current socket-peer limiter, requests may share a bucket. Treat this setting as a conservative smoke-test configuration only, not proof of per-client rate limiting.

Before enabling per-client limits, inspect actual Staging request headers and logs using controlled requests with distinct client addresses. Establish which trusted header Render/Cloudflare overwrites and the exact proxy chain; then implement and test that trusted source against forged `X-Forwarded-For` values. Do not set `trust proxy=true` or guess a hop count. Express warns that proxy trust must match the actual topology: https://expressjs.com/guide/behind-proxies/

## Not yet included

- No Cloudflare Worker Staging deployment or public frontend routing.
- No Production key copied or rotated.
- No changes to Production Render, GitHub Pages, or Cloudflare Production.
- No automatic deploys, PR merges, or main-branch changes.
- No claim of live acceptance until the service is actually created and its responses are recorded.
