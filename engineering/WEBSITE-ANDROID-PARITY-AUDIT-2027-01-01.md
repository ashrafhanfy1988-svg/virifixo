# VIRIFIXO Website / Android Parity Audit — 2027-01-01

## Scope
Read-only inspection of the repository default branch `main` and the Android candidate source on PR #146. No published files, Render service, YouTube API settings, or production configuration were changed.

## Confirmed repository state
- README documents the public GitHub Pages URL as `https://ashrafhanfy1988-svg.github.io/virifixo/` and identifies the repository root frontend as VIRIFIXO 5.5.
- Root `index.html` is Arabic-only (`lang="ar" dir="rtl"`), titled `VIRIFIXO 5.5 | Advanced Media Verification`, and uses the legacy marketing/demo layout.
- `public/index.html` is a separate 6.0 bilingual presentation/demo page. Its text frequently combines English and Arabic in the same labels and paragraphs (e.g. “English | Arabic”); there is no language-mode switch. Its relative links point to `privacy-policy.html`, `terms-of-service.html`, and `review-guide.html` within the public folder.
- The repository's root has `privacy.html` and `terms.html`, while the 6.0 public folder has separate `privacy-policy.html`, `terms-of-service.html`, and `review-guide.html`. This confirms the two site trees are not yet a single coherent release set.
- The Android candidate UI is `mobile/www/index.html` + `mobile/www/app.js`: a compact settings-style Safety Center, seven distinct report categories, language toggle, and separate YouTube/media/SafeLink/QR/security screens.
- The Android candidate connects YouTube checks to the existing Render API endpoint. Its API key remains server-side; no YouTube API setting was changed in this audit.
- The app source has native Android report bridge entry points for share, TXT save and PDF printing. The CI run verifies code contracts, but not successful physical-device PDF creation/reopen.
- The public 6.0 image “Save as PDF” control invokes browser print. It is not proof of a generated or saved PDF file.
- The 6.0 web page still presents a legacy marketing/demo experience with source lookup, local preview, EXIF, video frame extraction, and image/report views. It is not functionally equivalent to the Android Safety Center's separate SafeLink and QR Shield screens or unified seven-category evidence report.

## Honest capability disclosures to preserve
- Antivirus: NOT SCANNED / NOT PERFORMED.
- AI-generated or manipulated media: NOT VERIFIED / NOT PERFORMED.
- Account/device intrusion detection: NOT CHECKED; account page is guided manual review only.
- SafeLink and QR Shield: local URL/payload heuristic review only; no destination reputation, web-page inspection, or antivirus.
- YouTube: public metadata lookup only; not an authenticity, malware, account-ownership, or deepfake verdict.
- SHA-256: file fingerprint only, not a safety or authorship determination.

## Readiness gaps
1. Root website is behind the Android UI and uses a different language approach.
2. Root and `public/` policy/terms/review documents are split and linked inconsistently.
3. There is no website language toggle for complete Arabic-only / English-only mode.
4. Website report/export semantics are not equivalent to the app's unified report and native PDF flow.
5. Actual live Pages source/configuration was not readable via the available GitHub API connector in this audit; before deployment, verify the configured Pages publishing source and the live URL.
6. Exact APK 1.2.3 has CI/package/signing acceptance, but still needs physical Galaxy A16 runtime acceptance. PDF save/reopen and bilingual visual acceptance remain open.

## Safe next implementation sequence
- Keep this branch isolated from `main`.
- Create one canonical root website release candidate with explicit English/Arabic mode, consistent policy/terms/review links, accurate current-capability statements, and no claims of unimplemented detectors.
- Add automated static checks for language toggle, links, endpoint boundary, report disclaimers, and no exposed API key.
- Run a review preview before any production deployment. Do not merge or deploy without separate explicit approval.


## Candidate implementation now present on this isolated branch
- Root `index.html` is now a candidate based on the separate 6.0 page, not the deployed 5.5 root page. It includes an English/Arabic mode button that changes document language and direction, persists the selected language locally, and separates bilingual text into language-specific spans. The mode toggle also processes dynamic text and bilingual accessibility attributes.
- Canonical root copies of `privacy-policy.html`, `terms-of-service.html`, and `review-guide.html` were added so the 6.0 links resolve when served from the root.
- Added a public `safety-center/` web app based on the same Safety Center source used by the Android candidate: YouTube metadata, local media review, SafeLink, QR Shield, guided account-security review, and the unified evidence report.
- Added a browser print fallback for the web Safety Center. It opens the browser print dialog and instructs the user to choose Save as PDF; it does not claim a file is saved until the user completes that dialog. Android continues to use its native print bridge.
- The web Safety Center intentionally does not reference the Android build-time jsQR bundle, which is generated during the Android CI build and is not committed as a source file. It uses browser BarcodeDetector when available and clearly discloses that users can paste QR text if image decoding is unavailable.
- Added a free GitHub Actions static candidate check. Run `53164304452` completed successfully for commit `9b26aec8da183b805194c632abb1f41a1eeb6284`, validating language-mode code, JavaScript syntax, local policy links, Safety Center asset references, PDF print fallback, and the server-only YouTube API boundary.
- This is still a source candidate, not a deployed site. No Pages deployment, Render deployment, API configuration change, or production file update occurred.

## Remaining acceptance gaps
1. Legal pages are English-first with bilingual headings and selected Arabic paragraphs; they are not yet a complete language-toggle experience. They need a reviewed complete Arabic translation or clearly separated Arabic versions.
2. The main-site and Safety Center language behavior has static/syntax validation only. Rendered desktop/mobile layout, RTL clipping, keyboard navigation and full user journeys have not been visually/browser tested.
3. The web QR image path depends on browser BarcodeDetector. Unsupported browsers must use the text-paste path; Android CI packages the local jsQR fallback separately.
4. Browser and Android PDF save/reopen must still be tested with actual generated files.
5. The exact Android 1.2.3 APK still needs physical Galaxy A16 install/runtime acceptance.
6. Live GitHub Pages publishing configuration was not read; verify the source branch/folder and the live URL before any production deployment.

