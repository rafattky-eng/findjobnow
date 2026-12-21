# Changelog — FindJob Now V32.0.0

## V32.0.0 — Dual resume upload + combined master profile
- Resumes screen: two independent slots (English / Japanese-optional), each with its own status chip, Replace, Remove and Re-analyze
- Uploading one language never touches the other (separate IndexedDB keys, state, analysis and profile)
- English and Japanese profiles are editable on their own tabs; edits are flagged `_userEdited` and survive re-analysis
- Combined tab: read-only master profile (STATE.profile) used for all job matching, with conflict list
- Merge rules: scalars EN-first, unions for languages/skills/certifications/roles, years of experience = max (never the sum), higher seniority wins
- Job scoring: +8 and "Japanese language match" when a posting asks for Japanese and the profile has Japanese or JLPT N1–N3
- Reload restores both resumes and rebuilds the combined profile; profiles missing but resume stored → silently re-analysed on load
- Fix: V31 dropped resumeEn/resumeJp/profileEn/profileJp on reload (migrate() rebuilt state from defaults) and never ran its migrations (schemaVersion was always reset to current)
- Backup export/import carries profileEn/profileJp/comparison and resume metadata (never the JP blob); Start over deletes all stored resumes
- Schema 32 + migrateToV32(); cache name fj-v32.0.0; CSP, IndexedDB name/version and styles unchanged; no new network calls

---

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
