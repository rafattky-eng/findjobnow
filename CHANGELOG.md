# Changelog — FindJob Now V31.0.0

## V31.0.0 — Bilingual upgrade
- Independent English and Japanese resume storage (IndexedDB keys resume_en / resume_jp)
- Dual analysis and dual editable profiles
- Field-level copy; profile JSON + text download
- Comparison view (match / conflict / language-only)
- Navigation: Home · Resumes · Profiles · Jobs · Apply
- Migration from V30 single profile → English profile
- Preserved job search, Assisted Apply, filters, external Japan links

## Limitations (honest)
- PDF/DOCX styled export for Japanese still limited (JSON + TXT provided; print-friendly text)
- No OCR for scanned-only PDFs in this build
- No fabricated JLPT/skills; empty = not found
- Japan domestic vacancy APIs still external-link based on static hosting
