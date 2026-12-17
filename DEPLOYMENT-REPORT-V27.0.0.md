# Deployment Report — FindJob Now V27.0.0

**Date:** 2026-12-17  
**From:** 26.1.0 → 27.0.0

## Deliverables
- `app.js`, `styles.css`, `index.html`, `sw.js`, icons, `manifest.webmanifest`
- CHANGELOG.md, this report

## CSP
Added connect-src hosts: jobs.gaijinpot.com, www.careercross.com, www.daijob.com, jobsinjapan.com  
(HTML boards may still fail CORS; UI reports 🚫 in source health — use Japan Deep Search.)

## Constraints honored
- No backend, no auto-submit, no fake Submitted.
- Assisted apply only.

## Deploy
1. Upload ZIP root files to `rafattky-eng/findjobnow`.
2. Hard-refresh → `fj-v27.0.0` / footer v27.0.0.
3. Live: https://rafattky-eng.github.io/findjobnow/
