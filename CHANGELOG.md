# Changelog — FindJob Now V33.0.0

## V33.0.0 — Senior-friendly Smart Apply for Tokyo
- Primary English resume upload flow with clear STEP 1–5 home workflow
- Three large search choices: Smart Apply, Easy Apply, Search Jobs
- Job results partitioned into Average / Middle / High level sections (target up to 10 each)
- Global employer deduplication across sections
- Default exclusions: sales jobs and hands-on coding jobs (toggleable in Settings)
- Accommodation and overseas-assignment preference switches
- Light / Dark / System theme with persistence
- Text size: Normal / Large / Extra Large
- Senior-friendly mode (見やすい表示モード)
- Settings panel for theme, text, senior mode, exclusions
- Schema 33 + migrateToV33(); cache `fj-v33.0.0`
- Preserves V32 bilingual profiles, resumes (IndexedDB), tracker, bookmarks, notes
- Accessibility: removed maximum-scale lock; larger tap targets; clearer labels

## V32.0.0 — Dual resume upload + combined master profile
- Independent English / Japanese resume slots and profiles
- Combined master profile for matching
- Japanese language scoring bonus

## Limitations (honest)
- Live Japan vacancy feeds depend on public APIs; when sparse, use Search Jobs external boards
- No OCR for scanned-only PDFs in this build
- Automatic Japanese translation of profile is heuristic / structured mapping — not a full NMT service
- Never invents vacancies to fill count targets
