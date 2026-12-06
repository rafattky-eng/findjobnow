# FindJob Now V9.3.0 — Test Report (6 December 2026)

## Passed (desktop Chromium 390px viewport, headless, offline from third-party hosts)
- `node --check app.js`; manifest JSON valid; version 9.3.0 in app.js, index footer, manifest, sw.js (`fj-v9.3.0`), README, changelog.
- Privacy line renders. Quick start button present; after use: view = dashboard, location = Tokyo, visa/Japanese/experience left unset, wizard resumes at step 3.
- Industries Select All (17/17) and Clear (0). Job filters All / Clear present.
- Matches tab: CV status card, dismissible verify banner, Broaden-search card on empty results.
- Prepare application opens the 4-step checklist sheet; applied count stays 0 until **Mark applied** is tapped (then 1) and the sheet closes.
- No page errors.

## Live-site check
- https://rafattky-eng.github.io/findjobnow/ serves V9.2.0 (footer "v9.2.0", Prepare-application wording in the HTML meta). The UpJfind555.txt claim that Pages is stale was not reproduced.

## Not tested (needs a real device)
- iPhone Safari / Home Screen PWA: CV upload, IndexedDB, clipboard, external tab, SW update prompt.
- Live third-party feed availability.
