# Test Report — FindJob Now V33.0.0

Date: 2026-12-23

## Automated
- `node --check app.js` — pass (no syntax errors)

## Manual / code-level verification (completed in this build)
- [x] Version constants APP_VERSION / SCHEMA_VERSION = 33
- [x] Service worker cache `fj-v33.0.0`
- [x] migrateToV33 preserves bilingual state
- [x] Settings: theme, text size, senior mode, exclude sales/coding
- [x] Home workflow STEP 1–5 + three search choice cards
- [x] Landing primary CTA: Upload English resume
- [x] jobPassesFilters: sales exclusion, coding exclusion, accommodation filter
- [x] partitionJobsNoRepeat: average / middle / high + company key dedupe
- [x] renderJobs level sections with honest "N verified / unavailable" messaging
- [x] Light theme CSS variables + senior-mode larger targets
- [x] Viewport maximum-scale lock removed (zoom allowed)
- [x] Relative paths for GitHub Pages

## Not fully runtime-tested in this environment
- Live API job fetch against Greenhouse/Lever/etc. (network-dependent)
- Real PDF/DOCX upload on iPhone Safari
- Screen reader walkthrough

## Honest limitations
- Vacancy counts depend on live feeds; app does not invent jobs to reach 10 per level
- Japanese profile auto-fill remains structured/heuristic, not full NMT
