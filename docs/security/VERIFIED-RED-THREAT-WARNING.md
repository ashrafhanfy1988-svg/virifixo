# VIRIFIXO — Verified Red Security Warning

**Status:** UI contract and guarded rendering hook. No threat-intelligence provider is connected by this change; the screen remains hidden unless a future server response supplies a fully attributed confirmed finding.

## User experience

When an actual check returns a confirmed threat, show a high-visibility warning panel with the heading **SECURITY WARNING — REVIEW BEFORE OPENING / تحذير أمني — راجع قبل الفتح**. Display the specific finding, evidence, provider, and check time. Categories currently allowed by the UI contract: phishing, malware, impersonation, and fraud.

## Trigger requirements

The red warning is rendered only when all are present:
- `confirmed: true` from a trusted, reviewed provider integration;
- a recognized category;
- non-empty provider name;
- non-empty evidence description;
- non-empty check timestamp.

Missing, malformed, stale, unallowlisted, unavailable, or heuristic-only findings must not trigger the red warning. Adding a provider ID requires a code-reviewed change after provider terms, provenance, false-positive handling, privacy, and server-side response validation are reviewed. The current URL-text heuristic is not threat intelligence and must never be promoted to a confirmed malware/phishing verdict. It may trigger a review/amber state only.

## Wording and technical boundaries

- Say **confirmed phishing indicator**, **malware threat indicator**, **impersonation indicator**, or **fraud indicator**—not “this person is a hacker/scammer.”
- Say “malware threat indicator” only when the source actually identifies malware; a suspicious URL alone is not proof that a YouTube video contains a virus.
- A channel-name mismatch is not proof that the account is hacked.
- Display the warning prominently, but never disable or gate the official YouTube player. YouTube policy requires that access to a video not be conditioned on a non-play action. The user remains responsible for deciding whether to proceed.
- A warning is scoped to the specific evidence and provider result; it is not a criminal accusation or a universal judgment about all content from that creator.

## Current implementation boundary

The Android preview contains a guarded red-warning renderer and a reserved alert panel. The warning is advisory and does not block YouTube playback. The current app does not supply `metadata.verifiedThreatFinding`; therefore the panel remains hidden. No live antivirus, malware scan, domain reputation, or channel-compromise provider is connected. This is a UI contract, not a claim that threat detection is operational.

## Acceptance tests

- Red rendering requires confirmed=true, recognized category, provider, evidence, and timestamp.
- Unknown categories and incomplete findings are rejected.
- Heuristic-only URL flags do not trigger the red state.
- Wording explicitly avoids claiming a YouTube-hosted video itself contains a virus without evidence.
- Arabic and English text remain available.
