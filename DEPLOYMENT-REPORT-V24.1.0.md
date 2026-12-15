# FindJob Now V24.1.0 — Deployment Report

## Files changed
- `app.js` — travel-first scoring, international employers, career portals, discovery modes, never-empty recommended, portal UI, location chips
- `index.html`, `sw.js`, `manifest.webmanifest` — version 24.1.0 / fj-v24.1.0
- `README.md`, `CHANGELOG.md`, this report

## Features added (vs V24.0)
- Travel/hospitality always prioritized; software eng suppressed for non-tech profiles
- MOFA / JETRO / JICA / HelloWorld / Tokyo Foreigners Center / UN career links
- International employer set (Google Japan … KPMG Japan + travel majors)
- Travel Industry Portal with categorized one-click source cards
- Discovery modes: travel | foreign | embassy | government
- Recommended always shows top 10 (fallback when none ≥80%)
- Location filter chips on Home
- Larger dual CTA buttons on Home

## Validation
- `node --check app.js`: PASS
- Version consistency: 24.1.0

## Deployment
Push package to GitHub Pages root. Activate service worker `fj-v24.1.0`.

## Remaining limitations
- Feed volume still depends on upstream APIs
- Some ATS board slugs may return empty
- Government/embassy pages are career entry points, not scraped vacancy feeds
