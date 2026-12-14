# FindJob Now PWA V24.0.0

Japan-first job discovery and application assistant. Local-first PWA: resume → profile intelligence → real opportunities → apply assist → tracker.

## V24 priorities
- Useful job targets from travel / tourism / hospitality executive resumes (20+ titles).
- Job Preferences engine that influences search and ranking.
- Stronger Japan travel/hospitality coverage and employer database.
- Dual modes: Find Real Opportunities + Open Job Websites.
- Recommended (80%+) section and Home “Recommended For You”.
- Travel Executive Mode for senior profiles.
- Persistent back navigation.

## Deploy
Upload the contents of this package to the GitHub Pages root (`rafattky-eng/findjobnow`). Hard-refresh so `fj-v24.0.0` service worker activates.

## Limitations
- Match scores are local relevance estimates, not employer ratings or vacancy guarantees.
- Live listings depend on public ATS/remote feeds; some boards require optional Apify token.
- Scanned/image-only PDFs still need OCR (not included).
- No automatic applications are submitted.
