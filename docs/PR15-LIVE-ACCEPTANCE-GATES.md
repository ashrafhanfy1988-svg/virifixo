# VIRIFIXO — PR #15 Live Acceptance Gates

**Status:** Not executed; live infrastructure evidence is required.  
**Branch:** `fix/pre-review-hardening-dec-2026`  
**Production policy:** No Production configuration changes, key changes, deployments, or merge as part of this plan.

## 1. Automated evidence already recorded by PR

The PR description records Node.js 24 checks with 34 passing tests, 0 failures, 0 skipped, a browser MP4 test extracting five frames and restoring playback position, syntax validation, and a production dependency audit with 0 vulnerabilities. These results are local/CI evidence only.

## 2. Code/documentation discrepancy to resolve

- `lib/verify-rate-limit.js` keys the limiter only by `req.socket.remoteAddress` and explicitly ignores `CF-Connecting-IP` and `X-Forwarded-For` until the trust chain is verified.
- `public/review-guide.html` currently says the limiter uses `CF-Connecting-IP` from Render's managed Cloudflare edge.
- These statements do not describe the same implementation. The guide must be corrected to match the actual code, or the implementation must be changed only after the ingress chain is independently proven. Do not rely on the guide as evidence of the live identity source.

## 3. Required live acceptance matrix

| ID | Gate | Required evidence | Status |
|---|---|---|---|
| P15-01 | Identify actual Render ingress topology | Authoritative service/ingress configuration and observed sanitized request metadata | BLOCKED |
| P15-02 | Verify direct-origin reachability | Safe controlled check showing whether origin can be reached outside expected ingress | BLOCKED |
| P15-03 | Verify client identity source | Demonstrate which address the app sees for distinct clients; no forged-header trust | BLOCKED |
| P15-04 | Verify limiter window | Controlled requests through deployed service; confirm limit and reset behavior | BLOCKED |
| P15-05 | Verify 429 response | Actual HTTP 429 plus `Retry-After`, `RateLimit-Limit`, `RateLimit-Remaining`, and reset behavior | BLOCKED |
| P15-06 | Verify malformed/oversized POSTs | Requests are counted before JSON parsing; oversized body receives controlled 413 | BLOCKED |
| P15-07 | Determine instance count | Confirm one instance or prove shared limiter storage across instances | BLOCKED |
| P15-08 | Verify health and API behavior | Sanitized health result and controlled valid/invalid YouTube test without revealing key | BLOCKED |
| P15-09 | Confirm Google Cloud key association | Owner checks active key's project in Google Cloud Console; no key value copied or disclosed | OWNER CONSOLE CHECK |
| P15-10 | Hosted Preview | Preview URL reachable; CORS, CSP, and browser Network behavior inspected | BLOCKED |
| P15-11 | Local media privacy | Browser Network evidence confirms selected image/video bytes are not uploaded | BLOCKED |

## 4. Rate-limit design decision criteria

- The current socket-peer-only approach avoids trusting caller-supplied forwarding headers, but may group multiple users behind a shared ingress peer.
- Do not enable Express proxy trust or consume forwarded headers until the exact ingress chain and direct-origin restrictions are verified.
- The limiter is in-process. If more than one API instance can serve traffic, counters are not shared. Either enforce and document one instance or implement a shared store in a separately reviewed change.
- Confirm whether the intended response when bucket capacity is exhausted should be 503 or 429; tests and operational documentation must agree. Do not silently change status semantics.

## 5. Stop conditions

Stop if:
- the live client address source cannot be proven;
- a caller can bypass the intended ingress controls;
- a request unexpectedly reaches Production from a Staging test;
- an API key, token, or private data appears in logs or evidence;
- testing requires changing Production settings or credentials.

## 6. Acceptance decision

PR #15 remains **NOT ACCEPTED FOR LIVE DEPLOYMENT** until the blocked gates have actual evidence and the code/documentation discrepancy is resolved. Passing CI is not live Render acceptance.
