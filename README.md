# FindJob Now PWA V23.5.0 — Incremental Upgrade

V23.5.0 upgrades the existing V23 application without replacing its architecture or removing existing workflows.

## Improvements
- Real PDF text extraction using PDF.js (selectable-text PDFs).
- Real DOCX text extraction using Mammoth.
- Clear parser errors for scanned PDFs and legacy `.doc` files rather than pretending extraction succeeded.
- More useful travel/tourism/technology and management profile intelligence.
- More detailed part-time/hourly keyword coverage and relevance scoring.
- Japan-first filtering for remote-feed listings; worldwide / Japan-eligible remote listings retained.
- Recommended Jobs section (65%+ relevance estimate) above the complete results.
- ZIP profile package export including `profile.json`, `apply-note.txt`, `settings.json`, `tracker.json`, `history.json`, and the stored resume when available.
- ZIP import and restore; existing JSON package import remains supported.
- Safer external apply links and clearer status when an apply URL is unavailable.
- PWA cache/version updated to 23.5.0.

## Preserved
- Existing resume/profile workflow and SHA-256 resume memory.
- Existing ATS, remote-feed and optional Apify integrations.
- Existing job cards, apply assistant, bookmarks, tracker columns and drag/drop.
- Existing local-first storage, bilingual UI, dark theme, PWA shell and bottom navigation.
- No automatic job applications or submissions.

## Important limitations
- PDF extraction works for text-based PDFs. Image-only/scanned PDFs need OCR, which is not included in this incremental release.
- DOCX is supported; legacy binary `.doc` must be converted to DOCX or PDF.
- Job availability and application destinations depend on the upstream public feeds and employer ATS APIs. A match score is a local relevance estimate, not a guarantee of eligibility or a live-vacancy verification.
- The current app does not submit applications. The user reviews and submits on the employer's own page.

## Deploy
Upload the contents of this ZIP to the existing GitHub Pages repository, replacing the corresponding files. The service worker cache key is now `fj-v23.5.0`, so clients can update to the new shell after the service worker activates.
