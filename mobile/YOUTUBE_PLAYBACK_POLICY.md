# VIRIFIXO YouTube playback policy boundary

**Prepared:** 19 December 2026  
**Purpose:** Keep the optional VIRIFIXO review workflow compatible with YouTube API Services policies.

## Required behavior

- A valid single-video YouTube URL enables the official embedded player button.
- The user may tap Play without running a VIRIFIXO metadata check, opening a report, accepting a warning, or completing an additional confirmation dialog.
- The player loads only after the user taps the Play button; no automatic playback.
- VIRIFIXO may offer a separate optional Check with VIRIFIXO action and show a report above the player.
- A report or threat warning may inform the user's decision, but must never technically disable, delay, or gate the YouTube player.
- URL changes invalidate the old report and any report export, but a new valid YouTube URL remains playable.
- External URLs in video descriptions or QR payloads must never be opened automatically; their risk is separate from the YouTube-hosted video.

## Why

YouTube's official developer policy says an API client must not modify, add to, or block the standard playback function. It also says clients must not gate access to embedded video by requiring an action other than clicking the play button. The policy allows certain consent/playback-control overlays only when they do not conflict with YouTube player UI; VIRIFIXO avoids an extra confirmation dialog entirely.

Official references:
- https://developers.google.com/youtube/terms/developer-policies-guide
- https://developers.google.com/youtube/terms/developer-policies
- https://developers.google.com/youtube/terms/required-minimum-functionality
- https://developers.google.com/youtube/player_parameters

## Security and product wording

VIRIFIXO is a context and evidence review layer, not a guarantee that the device or video is malware-free. The current URL analyzer is local text heuristics only; no DNS lookup, destination-page scan, redirect following, malware reputation, antivirus, or account-compromise detector is connected. The red warning panel is evidence-gated and advisory; it is not a playback block.

## Acceptance tests

- Valid video URL enables the Play button before any API call.
- Tapping Play with no report loads the official embedded player.
- Tapping Play while an advisory or provider-attributed warning is visible still loads the official embedded player.
- No window.confirm, custom playback gate, or check-before-play requirement exists.
- No iframe is loaded before the user taps Play.
- The optional report is tied to the exact checked video ID and is invalidated on URL changes.
