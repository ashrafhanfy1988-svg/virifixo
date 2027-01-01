# Report acceptance contract — 1 January 2027

This note records the intended Android report contract on the isolated report-review branch.

## First-view categories

The report's full evidence model contains seven independent categories:

1. Audio
2. Visual content
3. AI generation / manipulation
4. Malware
5. Link / phishing indicators
6. Hacker / account or device intrusion (explicitly NOT CHECKED; no hacker identity claim)
7. Public source / publisher details

Each report shows the categories relevant to the selected input rather than forcing unrelated checks into every report. For example, local image reports omit audio and link checks; local video reports omit link checks. Malware and hacker/account/device intrusion remain visible as explicit NOT SCANNED / NOT CHECKED states. YouTube and standalone URL/QR reports use the complete category set, with non-applicable categories identified as such.

An unperformed or unsupported check must remain neutral and display an explicit unknown / not checked state. It must never be converted to “safe”, “original”, or “verified”.

## Current capability boundaries

- YouTube: public platform metadata only; publisher metadata does not prove account ownership or original authorship.
- Local image/video: local preview, supported metadata and file fingerprint evidence only; no validated visual-authenticity or AI detector is connected.
- AI/deepfake: NOT VERIFIED when relevant; no validated AI-media detector ran.
- Malware: NOT SCANNED unless an antivirus engine actually ran.
- SafeLink / QR: limited local text and payload indicators; no automatic destination opening, external reputation query, DNS lookup, destination-page scan or antivirus result.
- Intrusion: NOT CHECKED; the app does not inspect devices, accounts, sessions or networks for compromise.
- Source: show only public metadata returned by the platform; do not imply verified identity.

## CI recheck

The earlier workflow run #53151755760 failed on two stale assertions: it expected obsolete AI-disclosure wording and expected five cards even though the report now contains seven. The assertions on the current branch were updated to the current disclosure wording and seven-card contract. A fresh workflow run is required against the current branch head before the candidate can be accepted.

## Change-control

This is documentation on an isolated draft branch only. It does not authorize merging to `main`, production deployment, YouTube API changes, or external outreach. Physical Samsung Galaxy A16 acceptance, bilingual report review and PDF save/reopen testing remain separate requirements.
