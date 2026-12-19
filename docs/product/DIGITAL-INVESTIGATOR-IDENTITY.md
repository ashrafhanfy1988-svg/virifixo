# VIRIFIXO Digital Investigator — Visual Identity Specification

Status: approved concept / implementation specification. This document does not claim that the mascot or security capabilities are already shipped.

## Brand character

- Name: **VIRIFIXO Digital Investigator**.
- Form: one consistent, friendly, faceless robotic investigator; no human gender presentation.
- Role: a visual guide that helps users understand the verification report. It is not evidence and never determines a result.
- Appearance: recognizable navy-and-cyan armor, a clear VIRIFIXO chest mark, a simple inspection lens or scanner motif, and a calm, approachable posture.
- Avoid: human suspects, thieves, handcuffs, police badges, weapons, threatening poses, or imagery that implies a particular person/channel is guilty.

## Visual system

- Primary identity: deep navy with cyan/blue highlights.
- Confirmed warning state: red warning panel and warning icon, used only when a trusted, source-attributed finding meets the application's evidence requirements.
- No-warning state: blue/green calm state. The wording must describe only checks that actually completed.
- Incomplete state: blue/neutral information state; explicitly say that verification could not be completed.
- Keep the same character silhouette, proportions, and chest mark in every state. Only the surrounding UI/status lighting changes.

## Result language

Use precise, evidence-bounded wording:

| State | English label | Arabic label |
|---|---|---|
| No warning in completed checks | No warning found in completed checks | لم تُكتشف مؤشرات تحذير في الفحوص المكتملة |
| Confirmed provider finding | Warning — confirmed threat indicator | تحذير — تم رصد مؤشر تهديد مؤكد |
| Incomplete/unavailable checks | Unable to verify — additional checks required | تعذّر التحقق — يلزم إجراء فحوص إضافية |

Do not use “100% safe”, “virus-free”, “hacked”, “scammer”, “fake”, or “malicious person” unless the exact claim is supported by an authoritative source and the product has a reviewed basis to display it. Never label a video, channel, or person as dangerous based only on public metadata, visual style, or heuristic URL signals.

## Placement and behavior

- Show the character beside the completed report or in a compact result header; do not force it onto every screen.
- On small phones, prioritize the result label, evidence, source, timestamp, and next action. The character must not crowd or obscure them.
- The character is decorative/accessibility-hidden unless it conveys a meaningful status also expressed in text.
- Use accessible text and icons in addition to color; do not communicate status by color alone.
- Do not animate flashing red effects. Respect reduced-motion settings.

## Evidence and product contract

- The character is presentation only. The verification engine and evidence model determine all statuses.
- A YouTube Data API metadata lookup is not an antivirus scan, account-compromise check, or AI-origin detector.
- “Not checked”, provider timeout, and provider error must never become a green/safe result.
- A red confirmed-threat state requires a trusted provider/source, finding category, evidence/reference, check timestamp, and a documented mapping to the user-facing warning.
- If no threat-intelligence or antivirus provider is configured, do not show a confirmed malware warning. Show the checks that were actually performed and clearly mark unavailable checks.
- Do not upload local photos/videos or share URLs with an external reputation provider without explicit disclosure and consent where required.

## Implementation boundaries

- Target: isolated Android development work only.
- Keep this concept out of the public website, production API, Google Cloud settings, Render, Cloudflare, and YouTube review materials until separately approved.
- Keep the pull request in draft; do not merge or release as part of this specification.
- Before device acceptance, verify Arabic/English layouts, compact-screen behavior, TalkBack labels, contrast, reduced motion, and all three result states.
