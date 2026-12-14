# FindJob Now V23.5.0 — Validation & Deployment Report

## Files changed
- `app.js` — PDF/DOCX parsing, profile intelligence, search keywords and scoring, Japan-first remote filtering, recommended jobs, ZIP package export/import, safe application links.
- `index.html` — version 23.5.0 and asset query version.
- `styles.css` — version comment.
- `sw.js` — cache version 23.5.0 and parser/package library pre-cache list.
- `manifest.webmanifest` — version 23.5.0.
- `README.md` — V23.5.0 documentation and limitations.
- `CHANGELOG.md` — V23.5.0 changes.

## Features added
- PDF.js extraction for selectable-text PDFs.
- Mammoth extraction for DOCX resumes.
- Executive/travel/tourism/hospitality/technology profile signal improvements.
- Part-time and hourly job keyword expansion and relevance scoring.
- Recommended Jobs section for results with 65%+ local relevance score.
- ZIP package export/import with profile, note, settings, tracker, history and resume when present.
- JSON package import remains supported.

## Bugs / risks addressed
- Removed the false "best effort" PDF/DOCX filename-only extraction; parser errors are now visible.
- Avoids inventing Japan as the job location when an ATS feed omits location.
- Prevents non-HTTP application links from being rendered as external apply links.
- Preserves existing local storage key and core V23 workflow.
- Remote feed results are kept only when location explicitly indicates Japan or worldwide/anywhere eligibility.

## Validation
- `node --check app.js`: PASS.
- `manifest.webmanifest` JSON parse: PASS.
- HTML local asset references: PASS (after stripping version query strings).
- Version consistency (app, HTML, manifest, service worker): PASS.
- Feature-presence checks for PDF, DOCX, ZIP import/export, recommended jobs and no-auto-submit: PASS.

## Limitations
- Scanned/image-only PDFs still need OCR; this release extracts selectable PDF text.
- Legacy `.doc` files need conversion to DOCX or PDF.
- Live vacancy availability depends on third-party feeds and employer ATS APIs. The local match score is a relevance estimate.
- The current deployed GitHub Pages URL reported V19.0.1 when checked, while the repository files and uploaded ZIP were V23.0.0. This ZIP is V23.5.0; it has not been pushed from this session. Deploy the ZIP contents to the repository root to publish V23.5.0.
