# YouTube Reviewer Demonstration Runbook
## VIRIFIXO proposed video-verification handoff

**Audience:** YouTube API Services / product / policy / security reviewers  
**Status:** Reviewer preparation document; prototype only  
**Language:** English  
**Important:** This is a VIRIFIXO-side concept demonstration. It is not a YouTube feature, integration, partnership, or endorsement.

## 1. Objective of the demonstration

Show, in a short and reproducible sequence, how a viewer could move from a proposed, YouTube-approved entry point to the existing VIRIFIXO workspace with a video URL prefilled — while retaining user control, consent, and an explicit verification action.

The demonstration must not imply that the proposed control currently exists on YouTube. Present the standalone concept page as a VIRIFIXO mockup, not as a YouTube screen.

## 2. Recommended recording format

- Record the browser window or application only; do not expose desktop notifications, unrelated tabs, account details, API keys, environment variables, or private data.
- Use a public test video whose availability and URL have been checked immediately before recording.
- Use a clean browser profile or a private test session with no personal account information visible.
- Keep the recording unedited where practical. If editing is necessary, do not remove consent prompts, validation outcomes, or material limitations.
- Narrate in English and keep the cursor movements deliberate.
- Do not display developer tools containing secrets, cookies, authorization headers, or personal identifiers.
- Do not claim that the demo is running on YouTube or that YouTube has approved the design.

## 3. Before recording

1. Confirm the exact review branch and commit being demonstrated.
2. Open the standalone concept page from the review branch in a local or otherwise explicitly identified test environment. Do not imply that the GitHub Pages production site contains this page.
3. Confirm that the workspace destination is the same test build and that the handoff route is available.
4. Select a public video URL suitable for a basic metadata lookup. Do not use private, age-restricted, deleted, or otherwise restricted content for the primary happy-path recording.
5. Confirm that no secret is visible in the browser, page source, URL, or recording.
6. If a live API request is planned, use an explicitly approved test environment and its own controlled credentials. Never put an API key in the browser or URL. If no approved live test environment is available, demonstrate only the prefill and consent boundary and clearly label the API result as not demonstrated in this recording.

## 4. Suggested recording sequence

### Scene A — Identify the concept

Show the standalone VIRIFIXO concept page.

**Narration:**

“This is a VIRIFIXO-side illustrative mockup of a possible handoff. It is not part of YouTube, and it does not add a control to YouTube. Any placement, wording, branding, or launch mechanism would require YouTube's review and written approval.”

### Scene B — Enter a public video URL

Enter the selected public YouTube video URL in the form and submit the form.

**Narration:**

“The proposed flow passes only the video URL to the VIRIFIXO workspace. The concept page itself does not call the YouTube API or send a verification request.”

### Scene C — Show URL validation and prefill

Show the VIRIFIXO workspace with the accepted URL prefilled. Do not click Start Verification yet.

**Narration:**

“The receiving page validates the URL against supported HTTPS YouTube URL formats and normalizes it. The URL is prefilled only. No verification starts automatically.”

### Scene D — Show user consent

Show the applicable privacy and terms controls in the workspace. Explain that the viewer must review and accept the required terms before proceeding.

**Narration:**

“Consent remains in the VIRIFIXO-controlled interface. A URL supplied by an external caller is not treated as consent. The user must take the required action in this interface.”

### Scene E — Explicitly start a check, only if a controlled live test is approved

If a live test environment is not available or authorized, stop after Scene D and say so clearly.

If it is available, show the user explicitly selecting Start Verification and the resulting available public metadata report. Do not show credentials or raw network headers.

**Narration:**

“Only after the user explicitly starts the check does VIRIFIXO request the available public video information through its server-side YouTube Data API integration. The displayed metadata is supporting information; it does not prove that the video is authentic or false.”

### Scene F — Explain limitations

Show the report's source label and limitation notice, if present.

**Narration:**

“The report presents information returned by the API at the time of the request. Missing or unavailable fields do not indicate wrongdoing. Public metadata alone cannot establish authorship, provenance, truthfulness, manipulation, or AI generation.”

## 5. Negative tests to prepare separately

Do not overload the primary happy-path recording. Keep separate short evidence clips or a test log for these cases:

| Test input | Expected behavior |
|---|---|
| Non-HTTPS YouTube URL | Reject |
| Lookalike host such as `youtube.com.example.org` | Reject |
| Non-YouTube host | Reject |
| URL containing username/password or an explicit port | Reject |
| Malformed or non-11-character video ID | Reject |
| Duplicate video ID parameters or unsupported path | Reject |
| Channel URL supplied to the video handoff | Reject |
| Valid supported video URL | Prefill only; no automatic request |
| No user consent | Verification request must not proceed |
| User does not click Start Verification | No verification request |

Use synthetic or non-sensitive inputs for negative tests. Do not include secrets or personal data in test evidence.

## 6. Evidence checklist for the reviewer package

Include only evidence that has actually been captured and verified:

- [ ] Commit SHA and branch name for the demonstrated build.
- [ ] Screenshot of the standalone concept page showing its “not a YouTube feature” disclosure.
- [ ] Recording of a valid public video URL being entered.
- [ ] Recording of the validated, prefilled workspace before consent.
- [ ] Recording of the consent step and explicit Start Verification action.
- [ ] If an approved live test was performed: sanitized result view and date/time of test.
- [ ] Sanitized browser Network evidence showing which requests occurred and whether media bytes were transmitted, if making a no-upload claim.
- [ ] Test report for the negative cases listed above.
- [ ] Clear statement of what was not tested.

Do not substitute source-code tests for browser Network evidence. Do not describe an unperformed live API test, hosted Staging test, or YouTube-side test as complete.

## 7. Current evidence and outstanding work

The review branch has automated source tests for the handoff URL parser, prefill behavior, consent boundary, concept-page behavior, API integration behavior, and local-media source-level upload boundary.

The latest recorded run on commit `6eda6d40218ae42dae019a2f653ab7e641168313` reported:
- 39 tests passed;
- 0 failed, 0 cancelled, 0 skipped;
- `npm audit --omit=dev` reported 0 production dependency vulnerabilities at the time of that run.

The run used an empty `YOUTUBE_API_KEY` and did not contact YouTube or Render. These results are automated test evidence only.

Outstanding before any production-grade demonstration or release:
- hosted Staging environment and browser validation;
- sanitized browser Network/HAR evidence;
- verified CORS/CSP and Staging-to-Production isolation in the hosted environment;
- review of ingress/proxy topology before setting any proxy trust configuration;
- YouTube's written approval and documented invocation/security requirements.

## 8. Reviewer discussion questions

If YouTube wishes to explore the concept, request written guidance on:
1. Whether an external independent verification handoff is permitted.
2. Which launch mechanism and placement, if any, would be acceptable.
3. Required origin authentication, signatures, parameters, branding, and disclosures.
4. Privacy, consent, retention, deletion, and security review requirements.
5. The approved testing and release process.

## 9. Closing statement

“VIRIFIXO is an independent project proposing an optional verification handoff. We are seeking guidance on whether and how such a flow could be permitted. We will not place controls on YouTube, use YouTube branding, or activate a live integration without YouTube's written approval and technical requirements.”
