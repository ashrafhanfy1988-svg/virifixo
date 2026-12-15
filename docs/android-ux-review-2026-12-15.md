# VIRIFIXO Android prototype — UX review
**Review date:** 15 December 2026  
**Source reviewed:** `mobile/www/index.html` on `android/google-play-prep`.  
**Review type:** source/UI structure inspection; not a hands-on device usability study.

## What is already clear
- The prototype has four simple bottom-navigation destinations: Home, YouTube, Media, and Account.
- The Home screen presents two primary tasks: YouTube check and Local media.
- English/Arabic switching is built into the page and updates text direction for Arabic.
- The media workflow separates file selection from the explicit Analyze button.
- The Account screen clearly labels plan rows as placeholders and says that sign-in, billing, and purchases are inactive.
- The page identifies VIRIFIXO as independent and not affiliated with or endorsed by YouTube or Google.

## UX gaps to resolve before a wider demonstration
1. **SafeLink and QR Shield are not in this Android navigation or screen set.** They should not be presented as available Android features until a tested screen and flow are added.
2. **The Account tab can imply an active account service.** Consider renaming it to “Plans” / “الباقات” until login and billing exist, or keep the first line visibly marked “Coming later / قيد التطوير”.
3. **The YouTube screen in this local-first branch validates URL format only.** The wording should remain explicit; do not let the user mistake validation for a real API check. The connected Android preview is a separate draft track.
4. **Local-media results need a clear completion summary.** Keep the file name optional or locally displayed only, show supported formats/size limits before selection, and make clear that EXIF and sampled frames are indicators rather than proof.
5. **Error states need plain-language recovery guidance.** Distinguish unsupported format, oversized file, unreadable/corrupt media, unavailable video codec, and no metadata found.
6. **Avoid unnecessary installation friction.** The separate PWA preparation track offers a browser-supported install prompt where available. Android's operating-system/browser confirmation and security checks must not be bypassed; never ask users to disable Play Protect or enable unknown-source installation as a normal product step.

## Recommended order
- Keep Home focused on the two currently implemented tasks.
- Add SafeLink only after the consent-first transmission flow and privacy text are integrated and tested.
- Add QR Shield as a separate local-only task; show the decoded URL as text and require a deliberate user action before opening it.
- Rename or relabel Account as Plans until actual account and billing systems exist.
- Add accessibility checks for touch target size, screen-reader labels, keyboard focus, contrast, and long Arabic strings.
- Perform a short moderated test on the target Samsung device and at least one smaller-screen Android device before release.

## Acceptance checks
- A first-time user can identify the two available tasks without instructions.
- Language switching works on every screen without clipping or mixed-direction URLs.
- No local media is transmitted during selection or analysis; verify with runtime network capture.
- QR analysis never opens a decoded destination automatically.
- SafeLink sends no URL until explicit consent is checked, and its disclosure names the destination service.
- No placeholder account or plan control appears purchasable.
- The app does not instruct users to weaken Android security settings.

**Limit:** This review does not certify accessibility, physical-device compatibility, runtime privacy, or release readiness. Those require manual testing.
