# Deployment Report — FindJob Now V25.1.0

**Date:** 2026-12-17  
**Version:** 25.1.0  
**Scope:** JF251 iPhone UX optimization (no search-engine redesign)

## Changes applied
1. Job card actions: 2-column grid; Quick Apply removed from cards.
2. Home: Recommended / Tokyo / Travel / Executive only + 4 primary buttons (Find, Websites, Preferences, Sources).
3. New Sources page with REAL / INFORMATION / INTERNATIONAL / GOVERNMENT categories and compact 🔗 list rows.
4. Information sources (MOFA, JETRO, JICA, JNTO, Tokyo Convention Bureau) moved off Home into Sources.
5. Apply page holds readiness checklist (Resume / Profile / Application Note).
6. Job numbering and company grouping retained/enhanced.
7. CSS: `job-actions` grid, `source-list` / `source-link`, card overflow guards for iPhone width.

## Files updated
- `app.js` (version, jobCard, renderHome, renderSources, render switch, events, Apply readiness)
- `styles.css` (job-actions grid, source compact list, overflow)
- `index.html` (footer + script cache bust `?v=25.1.0`)
- `sw.js` (`fj-v25.1.0`)
- `CHANGELOG.md`, `README.md`, this report

## Deploy steps
1. Commit all root files to `rafattky-eng/findjobnow` (main / gh-pages as configured).
2. GitHub Pages serves from repo root or `/docs` per settings.
3. Hard-refresh or clear SW so clients pick up `fj-v25.1.0`.

## Live URL
https://rafattky-eng.github.io/findjobnow/

## Verification checklist
- [ ] Home has no Travel and Tourism Sources block
- [ ] Sources button opens categorized compact lists
- [ ] Job cards fit iPhone width; buttons do not overflow
- [ ] No “Quick Apply Ready” on job cards
- [ ] Apply page shows Resume / Profile / Note Ready
- [ ] Cards show #1, #2, …
- [ ] Footer shows v25.1.0
