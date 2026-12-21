# VIRIFIXO Smart Report Center — Product Specification

Status: Approved concept; implementation pending validation against the Android app structure.
Branch: feature/smart-report-center-spec

## Product decision

Keep the primary screen focused on the core verification action and its result. Do not add a row of separate feature buttons to the home screen. Provide one clearly labeled Report entry point, represented by a familiar settings/gear icon alongside the report label. The gear is a navigation affordance, not a general Android settings screen.

## Primary-screen principles

- One primary action: check/verify the submitted YouTube URL.
- Show the verification result and a single Report / Smart Report Center entry point.
- Avoid clutter and duplicate navigation.
- Preserve existing working verification and playback behavior.
- Do not change the production website, production API, YouTube API review configuration, credentials, or public deployment as part of this feature.

## Smart Report Center index

Each item opens its own detail view:

1. Verification Summary — concise outcome, confidence/limitations, and what was actually checked.
2. Channel & Video Identity — available channel/video identifiers and source identity.
3. Video Details — title, publication date, duration, views and other available metadata.
4. Image & Video Analysis — frame sampling and supported visual manipulation indicators.
5. Audio Analysis — only when an audio analysis engine has actually run; otherwise show Not analyzed.
6. Source & Provenance — available EXIF, C2PA, Content Credentials, and source metadata.
7. Link Safety — URL normalization, redirect/host analysis, and threat-intelligence results when available.
8. Warnings & Risks — evidence-based warnings with severity and explanation.
9. Recommendations — practical next steps tied to the findings.
10. Inspection Details — timestamp, methods, data sources, test coverage, and known limitations.

## Per-section status

Every section must show one honest state:
- Checked — the corresponding check ran and produced a result.
- Not available — the input or platform does not expose the required data.
- Not analyzed — no supported analysis was run.
- Needs review — findings are inconclusive or require human attention.
- Warning — a supported check found a risk indicator.

Never imply that missing data is evidence of safety, authenticity, or manipulation. Never claim a file is virus-free or media is authentic unless the product has a validated method that supports that exact claim.

## Report behavior

- Sections open independently and remain easy to navigate back to the index.
- Provide a concise explanation of why each finding matters.
- Distinguish observed facts, inferred indicators, and recommendations.
- A confidence score, if shown, must have a documented meaning and must not be presented as a probability unless calibrated.
- Full report export to PDF and share are planned only after report content and privacy behavior are validated.
- Minimize collection and retention of user data; explain what is processed locally versus sent to a service.

## Acceptance criteria

- Home screen remains uncluttered with one primary verification action and one report entry point.
- The report index contains the ten sections above, with clear names and descriptions.
- Each section accurately reflects whether its analysis ran.
- No fabricated, placeholder, or unsupported safety/authenticity claims appear as real results.
- Existing URL verification and YouTube playback flows continue to work.
- Feature is developed and tested on a separate branch; no merge or production deployment without explicit approval.
