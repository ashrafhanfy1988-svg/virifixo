# VIRIFIXO Android Device Security Posture — Scope and Acceptance

Date: 2027-01-01
Branch: spike/local-security-engines-2027-01-01
Status: design/feasibility only; not implemented or tested in the app.

## Product wording
Do not call this feature "hacker detection", "intrusion detection", or "device is clean". A normal Android application cannot inspect other apps' private data, sessions, or all device activity. The feature may report a limited **Device Security Posture Review** based on observable Android settings and user-guided checks.

Permitted result language:
- "Screen lock enabled / not enabled / unavailable"
- "USB debugging enabled / disabled / unavailable"
- "Developer options enabled / disabled / unavailable"
- "Active device administrators: [visible list] — review whether you recognize them"
- "VPN active — provider not assessed"
- "Security patch date: [date] — compare with device vendor update availability"
- "No supported posture signals indicate an issue" only when naming the exact signals checked; never "device is secure".

Never claim:
- that VIRIFIXO found or identified a hacker;
- that the device has no malware or is uncompromised;
- that every installed app, permission, account session, network connection, or other app's private storage was inspected;
- that a suspicious accessibility service, VPN, administrator, or developer setting is malicious without user review and corroborating evidence.

## Candidate signals (user initiated, on device)
1. OS/API level and Android security patch date, using public build metadata where available. The date is a patch-level indicator, not a guarantee that all vendor fixes are installed.
2. Screen lock configured, using KeyguardManager's device-secure state.
3. ADB and developer-options state, using read-only Settings.Global values where available. If the setting cannot be read, show "unavailable"; do not infer disabled.
4. Active device administrator list, if Android exposes it to the app. Show package/app labels for user review; do not label any item malicious.
5. Current active network VPN transport, if available through ConnectivityManager. This only indicates a VPN transport, not whether it is trusted or malicious.
6. Optional user-guided Android Settings walkthrough for accessibility services, notification access, install-unknown-app permissions, device admin apps, and account security events. Do not request accessibility, notification-listener, VPN, device-admin, or broad package-visibility privileges just to inspect the phone.

## Explicit exclusions
- No root, shell execution, exploit, background surveillance, keystroke capture, screen capture, credential collection, or covert tracking.
- No reading another app's private data or account tokens.
- No scanning the whole device filesystem. A file scanner may inspect only user-selected files granted through Android's Storage Access Framework.
- No automatic Play Protect status claim unless a documented public API provides it for ordinary apps; do not scrape Play Store or hidden system interfaces.
- No account-compromise claim without an official, user-authorized provider signal.

## UX and report requirements
- Run only after an explicit user action.
- Explain every permission before requesting it; prefer zero new permissions.
- Show each signal separately with source, timestamp, availability, and interpretation.
- Unknown/unavailable is not a pass.
- Keep posture findings separate from file malware, URL phishing, media authenticity, and AI-generation results.
- Do not persist sensitive lists unnecessarily; process locally and retain only the user's chosen report.
- Arabic RTL and English LTR must both be tested.
- If the user asks "am I hacked?", answer that the app cannot determine that conclusively and offer the exact checks it can perform.

## Acceptance gates
- Unit tests for each signal's available/unavailable/permission-denied path.
- Physical-device verification on Android 16 / Samsung Galaxy A16 before any UI claim.
- Confirm no sensitive data leaves the device by inspecting network traffic and app permissions.
- Verify that no hidden or privileged permission is introduced.
- Report text reviewed to remove absolute claims and distinguish posture indicators from compromise detection.

## Decision
A bounded, user-initiated Device Security Posture Review is feasible as a future module. A general hacker detector is not feasible for an ordinary Android app under the platform sandbox model. Keep current report state as **NOT CHECKED** until an implemented signal set passes device acceptance.
