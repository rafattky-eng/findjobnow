# Deployment Report — FindJob Now V26.1.0

**Date:** 2026-12-17  
**From:** 26.0.0 → **26.1.0**

## What this release does with the limitations
| Limitation | Product response in V26.1 |
|------------|---------------------------|
| No Mode A one-click on static hosting | Apply UI labels Assisted Easy Apply as recommended; no fake Submitted |
| Strict filters → few/zero jobs | Guidance panel + Widen / Deep Search / Websites actions |
| Apify token risk | Optional, device-local only, explicit warning |
| Deploy app.js gap | Package includes full app.js + styles.css — upload both to GitHub |

## Deploy checklist
1. Upload from ZIP to repo root: `app.js`, `styles.css`, `index.html`, `sw.js`, icons, `manifest.webmanifest`
2. Confirm footer **v26.1.0** and SW **fj-v26.1.0** after hard refresh
3. Test: Preferences → Low only → search → empty/few guidance appears
4. Test: Widen filters → Low+Medium → search again
5. Test: Apply → Assisted messaging, copy note/profile, open listing

Live: https://rafattky-eng.github.io/findjobnow/
