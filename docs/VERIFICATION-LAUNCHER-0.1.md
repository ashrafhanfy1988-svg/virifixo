# VIRIFIXO Verification Launcher — UI Prototype

## Purpose
Provide one clear entry point for the user to choose what they want to submit:
1. Public YouTube video URL.
2. Public YouTube channel URL.
3. Image file.
4. Video file.

## User flow
- User clicks **Start VIRIFIXO Verification**.
- A bilingual choice screen displays the four options.
- Video/channel choices reveal the relevant existing YouTube URL field and leave the existing policy-consent step in place.
- Image/video choices open the existing file picker with a type-appropriate filter.
- The existing verification and local file-analysis handlers remain responsible for processing and reporting.

## Current capabilities and limits
- YouTube URL checks use the existing VIRIFIXO server integration and depend on server/API configuration and YouTube API availability.
- Image and video files continue to be previewed and analyzed locally in the browser by the current demo. The selected file is not uploaded by this launcher.
- The launcher does not create new AI detection, provenance, or forensic capabilities.
- No YouTube website integration, extension, injected button, or platform-side placement is implemented or implied.
- The full original workspace remains available through existing navigation.

## Automated validation
- Node-based interaction tests cover opening/closing the selector, routing video/channel choices to the matching field, file-picker accept filters, and direct workspace navigation.
- The latest recorded CI run passed these tests. They do not replace manual desktop/mobile browser testing.

## Validation required
- Verify the launcher on desktop and mobile.
- Test each choice and confirm only the intended YouTube input is shown.
- Test file picker filters for image and video and confirm existing analysis actions work.
- Test consent gating and existing report rendering.
- Confirm no changes to the deployed public site; this is a development-branch UI prototype.
