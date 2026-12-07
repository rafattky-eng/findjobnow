# FindJob Now V9.8.0

**Release date:** 8 December 2026

Implements JF-972: Resume Results after upload, optional wizard, stronger Japan apply path.

## A. Resume Results screen (post-upload)
After resume analysis the app opens **Resume Results** instead of forcing the career wizard.

Contents:
1. Analysis summary — years, Japanese level, resume score, top skills, strengths
2. High / Medium / Low job recommendations (from resume only)
3. **See matching jobs now** — sets top role, opens Feed matches, runs live search
4. Direct Japan job-board chips (GaijinPot, CareerCross, Daijob, Jobs in Japan, LinkedIn Japan, Indeed Japan)
5. **Refine with career target (optional)** — opens the wizard only if the user wants filters
6. Go to Home

## B. Real jobs / apply online
- Expanded Greenhouse boards with Japan-focused companies (Mercari, SmartNews, Preferred Networks, Sakana AI, LY Corp, Rakuten, freee, Money Forward, LayerX, ANDPAD, etc.)
- Japan job-board search is the primary apply path on Resume Results
- Existing Apply Wizard still used when preparing an application from a card

## C. Simplified flow
Upload Resume → Resume Results → (optional) Search live matches / Board links / Refine wizard

Wizard is no longer required before seeing recommendations or searching.

## Cache
Service worker version: `fj-v9.8.0`
