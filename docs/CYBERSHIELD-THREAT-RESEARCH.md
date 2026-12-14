# VIRIFIXO CyberShield — Defensive Threat Research Notes

## Research finding: fake video lure and spyware delivery

A 2017 Citizen Lab investigation into commercial spyware associated with Cyberbit described a product called PC Surveillance System (PSS), also referred to in the report as PC 360. The documented campaign used emails that directed targets to a fake online video portal. The portal then presented a deceptive Flash Player update/download prompt. The researchers linked the spyware to Cyberbit, an Israel-based vendor.

Primary research:
- Citizen Lab, "Champing at the Cyberbit: Ethiopian Dissidents Targeted with New Commercial Spyware" (6 December 2017): https://citizenlab.ca/research/champing-cyberbit-ethiopian-dissidents-targeted-commercial-spyware/
- Citizen Lab evidence letter: https://citizenlab.ca/wp-content/uploads/2017/12/Citizen-Lab-Letter-to-Adobe.pdf

This is a historical threat report, not evidence that the same campaign or software is currently active. VIRIFIXO must not claim to detect PC 360 infections from a URL alone.

## Research finding: targeted-ad / zero-click spyware delivery

Citizen Lab's 15 October 2026 report "Exposing AdFection" documents spyware delivery through targeted online advertising, including findings concerning Discover-Tech and spyware infrastructure associated with Candiru/Integrity Labs.

Primary research:
- https://citizenlab.ca/research/how-discover-tech-turned-targeted-ads-into-a-pipeline-for-spyware/

Defensive implication: link scanning alone cannot detect every zero-click attack. CyberShield needs a separate threat-intelligence and device-forensics workstream, with carefully stated coverage limitations.

## Research finding: Pegasus-style link and zero-click attacks

- Amnesty International Security Lab describes targeted Pegasus link-delivery campaigns and the limits of relying on public indicators: https://securitylab.amnesty.org/latest/2025/03/journalists-targeted-with-pegasus-spyware/
- Citizen Lab documents Pegasus infrastructure and targeted exploit links: https://citizenlab.ca/research/hide-and-seek-tracking-nso-groups-pegasus-spyware-to-operations-in-45-countries/
- Amnesty describes historical WhatsApp zero-click exploitation attributed to NSO Group: https://www.amnesty.org/en/latest/research/2019/10/nso-group-tools-abused-whatsapp-to-target-human-rights-defenders-with-invasive-spyware/

## Defensive implementation roadmap

1. SafeLink: URL-only indicators for suspicious video/player-update lures, executable file paths, shortened links, and possible brand impersonation. The current prototype does not open links, inspect page contents, follow redirects, or check external reputation.
2. QR Shield: decode QR content locally, show the exact destination as text, then run SafeLink checks. Never auto-open QR destinations.
3. MediaGuard: inspect file metadata, formats, hashes, and safe static indicators. Do not execute or render untrusted active content on the server.
4. Threat Intelligence: ingest vetted, licensed indicators and publish source, timestamp, confidence, expiry, and false-positive context.
5. Device Forensics: evaluate consensual workflows and interoperability with Amnesty International's Mobile Verification Toolkit (MVT) and AndroidQF. MVT is a specialist forensic toolkit, not an end-user "clean device" guarantee:
   - https://docs.mvt.re/en/latest/introduction/
   - https://securitylab.amnesty.org/latest/2026/08/strengthening-the-tools-behind-consensual-forensics-secure-design-assessment/

## Product claims and safety boundaries

- A URL heuristic is not a device infection scan.
- A lack of public indicators is not proof that a device is clean.
- Sophisticated zero-click attacks may leave no suspicious link for SafeLink to inspect.
- Any device acquisition or forensic analysis must be explicit, informed, consensual, privacy-preserving, and handled by qualified personnel.
- No exploit code, spyware deployment workflow, device compromise, or unauthorized surveillance capability is part of VIRIFIXO's defensive roadmap.

## Current status

These notes are research and roadmap material. They do not represent implemented product features. SafeLink remains isolated on `feature/cybershield-safelink`; no production deployment or merge is authorized.
