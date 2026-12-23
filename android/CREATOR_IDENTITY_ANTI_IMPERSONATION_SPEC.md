# VIRIFIXO — Creator Identity & Anti-Impersonation

**Status:** Product/engineering specification only; not evidence that identity matching or impersonation detection is implemented.  
**Branch:** `feature/security-authenticity-report`  
**Release authorization:** Not granted.

## 1. Objective

Help a user understand which public creator/channel/account a submitted video belongs to, find contact routes the creator or organization has intentionally published, and identify warning signs of impersonation or scam accounts.

This feature must not attempt to discover private phone numbers, hidden email addresses, private social profiles, account-owner identities, or personal data unavailable through authorized public sources.

## 2. Information that may be displayed

### YouTube
Use only fields available through the existing approved YouTube integration and applicable YouTube policies:
- channel display name and channel ID;
- public channel URL and public profile image;
- public description and public website/social links, only where available and permitted;
- public business contact route only when explicitly published by the channel owner and accessible through an authorized method.

Do not add new YouTube API scopes, endpoints, fields, storage, retention, downloads, or exports without a separate policy review and explicit approval. Do not use scraping or attempt to bypass platform controls.

### Facebook / Meta
Display a public Page or profile link and business contact details only when they are publicly visible through an authorized source or supplied by the user. Do not scrape logged-in/private pages or infer personal identity from matching names/photos.

### WhatsApp
Display a WhatsApp Business click-to-chat link or business phone only when the creator/business has explicitly published it in a public channel or provided it with consent. Do not enumerate phone numbers, resolve private accounts, or claim that a number belongs to a person without reliable evidence.

### Phone and email
Show only contact details explicitly published for public/business contact or directly provided by the account owner with consent. Label the source and date checked. Never derive or guess a phone number from an account ID, username, or other data.

## 3. Identity and confidence language

Separate these concepts:
- **Channel identity:** the platform channel/account associated with the submitted video.
- **Public contact:** a contact route publicly published by that channel or business.
- **Cross-platform link:** a social link explicitly published by the channel, or independently confirmed by an authorized platform source.
- **Identity match:** a supported relationship between accounts, with source evidence.
- **Impersonation warning:** suspicious similarities or behavior that merit caution; not a definitive accusation.

Use statuses:
- `PLATFORM_ASSOCIATION_CONFIRMED`: the video-to-channel relationship is returned by the authorized platform source.
- `PUBLIC_LINK_PUBLISHED`: a link appears in the channel's public/authorized profile data.
- `OWNER_CONFIRMED_LINK`: account owner verified the link through an approved verification flow.
- `UNVERIFIED_EXTERNAL_ACCOUNT`: a similarly named account exists, but its relationship is not verified.
- `IMPERSONATION_INDICATOR`: evidence suggests possible impersonation, but is not conclusive.
- `NOT_AVAILABLE`: no authorized public contact information was found.
- `NOT_CHECKED` / `ERROR`: lookup was not performed or failed.

Never label a person as a scammer or impersonator solely because their display name, profile image, or logo resembles another account.

## 4. Evidence and provenance

For every displayed field, record:
- value;
- source platform and exact public URL or authorized API source;
- whether it was supplied by the channel owner, returned by an authorized API, or supplied by the user;
- retrieval/check timestamp;
- verification status;
- limitations.

Do not merge contact details from unrelated accounts. A contact route must remain attached to the source account that published it.

## 5. User-facing report layout

### Creator / Channel
- channel name;
- channel ID;
- canonical channel URL;
- public profile image where permitted;
- source and last-checked time.

### Public Contact Routes
- official website;
- public Facebook Page/profile link;
- public WhatsApp Business link/number;
- public business email/phone, if explicitly published.

For each item show one label: Owner-confirmed, Published by channel, Authorized platform data, User-provided, or Unverified.

### Identity & Impersonation Warnings
Explain:
- what matches or differs;
- which source was checked;
- why the mismatch matters;
- what the user should do next.

Suggested warning: "This external account has a similar name, but VIRIFIXO could not verify that it is controlled by the video creator. Do not send money or credentials until you confirm through the creator's official channel."

### Privacy notice
"VIRIFIXO displays public or owner-provided business contact information only. It does not reveal private phone numbers, hidden accounts, or non-public personal information."

## 6. Safe user actions

- Open the platform's public channel/page.
- Open a publicly published business contact link only after showing its destination.
- Copy a public contact value with its source attribution.
- Report a suspected impersonation through the relevant platform's official reporting process.
- Flag an unverified link for user caution.

Do not automatically message, call, follow, or open unknown links. Do not expose a user to a suspicious destination without a warning and explicit action.

## 7. Acceptance tests

1. A video resolves to the correct channel through the existing authorized YouTube response.
2. A public website/social link is shown with its source and timestamp.
3. A channel with no published phone number displays "Not publicly available" and does not attempt to infer one.
4. A user-provided phone number is labeled "User-provided — not independently verified."
5. A similarly named Facebook account is not presented as the creator's account unless the relationship is supported by an authorized source or owner confirmation.
6. A suspicious lookalike account produces a cautious indicator, not a definitive accusation.
7. Missing/failed lookups show NOT_AVAILABLE, NOT_CHECKED, or ERROR—not a fabricated result.
8. No private account data, phone enumeration, scraping, or platform-control bypass occurs.
9. Existing YouTube review scope, API configuration, production services, and public website remain unchanged.

## 8. Implementation sequence

1. Build a read-only Creator Profile section from fields already available in the existing approved API response.
2. Display only the channel's existing public/authorized information; initially show external social/contact links only if already present in the response or explicitly supplied by the owner.
3. Add source labels, timestamps, and unavailable/unverified states.
4. Design an owner-consent verification process before claiming cross-platform ownership.
5. Consider external platform integrations only after terms, privacy, security, and cost review.
6. Run acceptance tests and record evidence before any company demonstration.

**Important:** This document defines intended behavior. It does not claim that phone lookup, Facebook/WhatsApp discovery, cross-platform identity matching, or impersonation detection is currently implemented.
