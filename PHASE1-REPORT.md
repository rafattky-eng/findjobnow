# FindJob Now — V29 Phase 1 Report

**Version:** 29.0.0-phase1  
**Base:** 28.3.0  
**Date:** 2026-12-18  

## Completed changes
1. Unified search confirmation modal (criteria review → Confirm & Search / Cancel).
2. Safe Clear Filters confirmation (personal data preserved; navigates to preferences).
3. Preferences: Save Changes / Review & Search / Cancel (no automatic search on save).
4. All user search triggers routed through `requestSearch()` → confirmation.
5. Abort previous search when a new confirmed search begins.
6. Version, SW cache, manifest, script cache query updated.

## Modified files
- `app.js` — confirmation system, abortable fetch, event handlers, prefs UI
- `styles.css` — modal styles, danger button
- `index.html`, `sw.js`, `manifest.webmanifest`, `README.md`, `CHANGELOG.md`

## Tests performed (code-path / static)
| Test | Result |
|------|--------|
| Re-search opens confirmation before network | Implemented (handler → `requestSearch` → modal; fetch only on Confirm) |
| Cancel does not change settings or fetch | Implemented (`closeAppModal` only) |
| Clear confirm; Cancel preserves filters | Implemented |
| Clear confirm; Confirm clears filters only | Implemented (`applyClearFilters` does not touch resume/profile/tracker) |
| Edit Save Changes does not search | Implemented |
| Edit Review & Search opens confirm | Implemented |
| Existing sticky bar / branding / storage keys | Preserved |

## Tests not run in this environment
- Live iPhone Safari manual QA
- Network failure simulation against real feeds
- Full restaurant occupation accuracy (Phase 2)

## Remaining limitations
- Job feeds are still the same public Remotive/Jobicy + Greenhouse/Lever/Ashby sources as v28. Japanese domestic boards remain external-link only (Phase 3).
- Occupation strictness (restaurant vs software) not yet rebuilt (Phase 2).
- Resume parser not expanded (Phase 4).
- No-resume multi-step wizard not rebuilt (Phase 5).

## Deployment
1. Upload all files from this folder to the GitHub Pages root of `rafattky-eng.github.io/findjobnow/`.
2. Hard-refresh or clear site data once so SW `fj-v29.0.0-phase1` activates.
3. Confirm Re-search shows the modal before any “Searching…” toast.

## Next phase
**Phase 2 — Strict job category / occupation matching** (restaurant searches must not return software roles).
