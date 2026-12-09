# SafeLink 0.1 — Defensive Prototype

## Purpose
Provide a cautious first-pass assessment of a user-submitted URL without opening it.

## Current implementation
- Strictly accepts HTTP and HTTPS URLs only.
- Rejects embedded credentials and selected local/private destinations.
- Examines URL structure for selected risk indicators: IP-literal hosts, punycode, known shorteners, unusual ports/TLDs, excessive subdomains, and long URLs.
- Adds heuristic indicators for video/player-update lures, executable-download paths, and possible impersonation of selected major brands (Adobe, Microsoft, Apple, Google, YouTube, WhatsApp, Facebook).
- Returns an explainable indicator list and a heuristic score.
- Applies a best-effort in-memory request limit of 30 requests per 10 minutes per observed client IP. This is per process and may reset on restart; production deployment needs a shared rate-limit store and monitoring.
- Explicitly reports that redirects and external reputation have not been checked.

## Security boundaries
- No outbound HTTP requests.
- No DNS resolution.
- No automatic redirect following.
- No page rendering, JavaScript execution, downloading, or attachment opening.
- No claim that a low-indicator result means a URL is safe.
- Submitted URLs are sent to the VIRIFIXO application server for analysis; users should not submit private links or URLs containing access tokens.

## Known limitations
- Heuristic indicators can produce false positives and false negatives.
- Shortened-link destination inspection is not implemented.
- Threat-intelligence/reputation providers are not connected.
- Page-content analysis, QR scanning, and attachment analysis are not implemented in this increment.
- Brand matching is a small heuristic list, not comprehensive impersonation detection.
- This prototype is not a substitute for browser, endpoint, or network protection.

## Validation
At the latest recorded CI run, 19 SafeLink unit tests, 8 automated Verification Launcher/QR Shield interaction tests, and 5 YouTube URL tests (32 total) passed on Node.js 20. The dependency audit reported 0 vulnerabilities for the installed dependency tree at that run time. This automated coverage does not replace manual browser/device testing.

## Release control
This work is isolated on feature/cybershield-safelink. It has not been deployed or merged into main.
