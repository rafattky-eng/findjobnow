# FindJob Now V9.4.0 — Test Report (6 December 2026)
Headless Chromium, 390px, feeds mocked (no live third-party calls).
## Passed
- Syntax check; version 9.4.0 in app/index/manifest/sw/README.
- Location multi-select (Tokyo+Osaka+Overseas); Any replaces cities; work types toggle; role groups + group select + clear.
- Filtering with mocked Lever/Ashby data: Tokyo+Part → only stated part-time; Tokyo+Full → full only; Tokyo+Overseas → Japan first then overseas (labelled); Overseas only → non-Japan only.
- Apply kit for a manual job: name added to note, CV chosen inside kit and stored, Download button appears, Mark applied adds tracker entry only on tap.
- No page errors.
## Not tested (needs real devices / network)
- Live Lever/Ashby/Greenhouse board tokens (some may not exist; they fail harmlessly) and CORS on real responses.
- iPhone Safari: file upload, IndexedDB, Web Share with files, clipboard, installed-PWA update prompt.
