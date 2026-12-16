# FindJob Now V25.0.0 — Deployment Report

## Files Modified
- `app.js` — Japan Deep Search, Tokyo scores, Travel Executive, employer DB, dashboard sections, portals, Quick Apply, version 25.0.0
- `styles.css` — job numbering helpers (retained)
- `index.html` — v25.0.0 cache bust
- `sw.js` — `fj-v25.0.0`
- `CHANGELOG.md`, `README.md`, `DEPLOYMENT-REPORT-V25.0.0.md`

## Features Added
1. Japan Deep Search Mode (multi-board direct URLs, new-tab open)
2. Top 10 Government & International Jobs on Home
3. Expanded employer priority database (travel / foreign / government)
4. Japan Deep Search entry points on Home and Jobs

## Features Improved
1. Tokyo Priority Engine scoring (Tokyo +25, Yokohama +20, Remote/Anywhere +15)
2. Travel Executive auto-enable and stronger junior de-rank
3. REAL JOB vs INFORMATION sources separation
4. Company grouping with Top Position + more-count
5. Job numbering across lists
6. Recommended For [Name] personalization
7. Apify-optional with Deep Search fallback messaging
8. Profile experience flags detection

## Known Limitations
- Live scrapes still depend on public ATS/remote feeds and optional Apify; Deep Search URLs are the reliable fallback.
- Multi-position counts are local to the current result set.
- Quick Apply does not auto-submit employer forms.
- Some Japanese boards (Mynavi, Townwork, Baitoru) open home/search hubs rather than pre-filled keyword deep links when public APIs are limited.
- Ranking scores are local estimates.

## Deployment Status
- Syntax check: PASS
- Package: FindJobNow-PWA-V25.0.0.zip
- Target: https://rafattky-eng.github.io/findjobnow/

## GitHub Pages URL
https://rafattky-eng.github.io/findjobnow/
