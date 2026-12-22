# Changelog — FindJob Now V32.0.0 (dual resume)

Built to HFV3344 (V31 → V32 dual resume) acceptance criteria.

## sw.js
- Cache name: `fj-v32.0.0`
- Comment label set to V32.0.0

## index.html
- Script: `./app.js?v=32.0.0`
- Footer: `FindJob Now · v32.0.0`

## app.js
- `APP_VERSION = "32.0.0"`, `SCHEMA_VERSION = 32`
- State: `resumeEn` / `resumeJp`, `profileEn` / `profileJp`, `analysisEn` / `analysisJp`, `comparison`, `activeProfileLang`
- `migrateToV32()` after V31 migration; bilingual fields restored on reload
- Dual upload UI: English (required) + Japanese (optional) slots; independent Replace / Remove / Re-analyze
- `uploadResumeForLang(file, langKey)` / `removeResumeForLang(langKey)` — one language never overwrites the other
- IndexedDB keys `resume_en` / `resume_jp` (+ legacy `resume` mirror for EN)
- Boot restore from IndexedDB when hash exists but profile missing
- `combineProfiles` / `rebuildCombinedProfile` / `buildComparison`
  - yearsExperience = Math.max(EN, JP) — never sum
  - Combined profile is what job matching uses
- Profile tabs: English | Japanese | Combined (combined read-only + conflicts)
- `scoreJobMatch`: +8 Japanese language match when posting asks for Japanese / JLPT and profile has Japanese or JLPT N1–N3
- Restart clears both resumes + profiles; backup exports metadata only (no blobs)
- No new network calls; CSP / local-first unchanged
- `classifyOccupation`, `occupationPassesCategories`, `selectedJobLevels`, strict level gate unchanged

## styles.css
- Unchanged (existing classes cover dual slots and tabs)

## Acceptance
- EN and JP upload in any order; independent remove/replace
- JP-only and EN-only both work
- Combined master profile for matching
- Reload restores from IndexedDB without re-upload
