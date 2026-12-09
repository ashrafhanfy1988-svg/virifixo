# SafeLink 0.1 — Defensive Prototype

## Purpose
Provide a cautious first-pass assessment of a user-submitted URL without opening it.

## Current implementation
- Strictly accepts HTTP and HTTPS URLs only.
- Rejects embedded credentials and local/private destinations.
- Examines URL structure for selected risk indicators (IP-literal hosts, punycode, known shorteners, unusual ports/TLDs, excessive subdomains, and long URLs).
- Returns an explainable indicator list and a heuristic score.
- Explicitly reports that redirects and external reputation have not been checked.

## Security boundaries
- No outbound HTTP requests.
- No DNS resolution.
- No automatic redirect following.
- No page rendering, JavaScript execution, downloading, or attachment opening.
- No claim that a low-indicator result means a URL is safe.

## Known limitations
- Heuristic indicators can produce false positives and false negatives.
- Shortened-link destination inspection is not implemented.
- Threat-intelligence/reputation providers are not connected.
- Brand impersonation, page-content analysis, QR scanning, and attachment analysis are not implemented in this increment.
- This prototype is not a substitute for browser, endpoint, or network protection.

## Validation
Run npm test on Node.js 20 or later. The GitHub Actions workflow in this branch runs the same test command.

## Release control
This work is isolated on feature/cybershield-safelink. It has not been deployed or merged into main.
