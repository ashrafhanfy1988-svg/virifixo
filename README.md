# VIRIFIXO 6.0

Frontend release label: 6.0  
API engine version: 5.6 (as reported by `server.js`)  
Declared Node.js engine: `>=20` (`package.json`); current isolated GitHub Actions CI uses Node.js 24.

Public site: https://ashrafhanfy1988-svg.github.io/virifixo/
Privacy: https://ashrafhanfy1988-svg.github.io/virifixo/privacy.html
Terms: https://ashrafhanfy1988-svg.github.io/virifixo/terms.html

**Publishing-path note:** The repository contains both root-level `index.html` / `privacy.html` / `terms.html` and a `public/` frontend with `public/index.html` / `public/privacy-policy.html` / `public/terms-of-service.html`. The `public/` interface links to the latter privacy/terms filenames, while this README's top-level links point to the root-level pages. Confirm the GitHub Pages publishing source and test the exact deployed routes before treating either set as the canonical live policy pages. This documentation note does not change or delete either page set.

## Frontend
- Public YouTube metadata lookup through the Render API.
- Local image preview, EXIF inspection, video preview and five-frame extraction.
- ExifReader 4.57.0 is self-hosted from `public/vendor/`; its MPL-2.0 licence text is retained alongside the bundle.
- Local media files are processed in the browser and are not uploaded by this frontend.

## Render API
- Base URL: https://virifixo-1.onrender.com
- Health: GET /health
- Verify: POST /api/verify with {"type":"video"|"channel","url":"https://..."}
- Uses YouTube Data API v3 only; no YouTube page scraping.
- Required environment variable: YOUTUBE_API_KEY. Set it in Render Dashboard → service → Environment, then redeploy. Never put the key in frontend code or GitHub.
- Supported channel URLs: /@handle, /channel/UC..., /user/username. Custom /c/... URLs are not resolved.
- /health returns HTTP 503 until the API key is configured.

Official policy: https://developers.google.com/youtube/terms/developer-policies

## Review-only CI evidence
The PR #7 code-bearing baseline commit `7a27b36dfde9f5eca9a063782a889dcd1de2ff37` completed isolated CI run [#48234685816](https://github.com/ashrafhanfy1988-svg/virifixo/actions/runs/48234685816) successfully. The run generated and uploaded a CycloneDX production SBOM. This is review-branch automation evidence only; it is not proof of live Staging/Production acceptance or a deployment. See `docs/STAGING-ACCEPTANCE.md` for the evidence boundary.
