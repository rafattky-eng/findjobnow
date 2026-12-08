# FindJob Now V16.0.0

Japan-focused, mobile-first job discovery and application tracking PWA. Private, free, no sign-up.

## V16.0.0 — JFU16 implementation
- Evidence-led ranking: 25% profile-fit estimate, 20% listing quality, 20% freshness, 15% explicit visa signal, 10% confirmed Easy Apply signal, 5% source-evidence score, 5% Japan location.
- Freshness bands: 0–1 day 100; 2–3 days 90; 4–7 days 80; 8–14 days 60; 15–30 days 40; 30+ days 10.
- Deduplication by normalized company + title + location; newest dated listing replaces older duplicate.
- Easy Apply is only shown when the listing itself explicitly says Easy Apply. Greenhouse/Lever/Ashby/SmartRecruiters are not automatically treated as Easy Apply.
- Visa support is a text signal only. Unknown is not treated as supported. Confirm eligibility and immigration policy with the employer.
- Interview figure is a local profile-fit estimate, NOT a statistically validated probability of receiving an interview.
- Application difficulty is a heuristic based on listing text; unknown means insufficient evidence.
- Job feed dashboard reports confirmed Easy Apply and visa signals, and application funnel rates.
- Added this-week and Tokyo filters. Existing save/applied/interview/offer/rejected tracker and 7-day follow-up suggestions retained.

## Sources and limitations
The app queries public Jobicy, Remotive, Greenhouse, Lever, Ashby and SmartRecruiters feeds configured in `app.js`. Results are not a complete index of CareerCross, Daijob, LinkedIn, GaijinPot or Jobs in Japan; these remain separate search destinations where provided by the existing app. Feed access depends on provider availability and browser CORS.

A feed response does not prove a vacancy remains open. Browser-side checks cannot reliably test every employer URL because of CORS and anti-bot controls. The app therefore labels listings as requiring employer-page verification rather than falsely claiming to detect 404/expired jobs.

The app does not submit applications, upload CVs to employers, send email, or generate background push alerts. It prepares application material and opens the employer page; the user completes submission and updates the tracker.

Employer trust is not objectively measurable from public feed data. The displayed score is explicitly a source/listing-evidence score, not an endorsement or a guarantee that an employer is safe. Watchlist push alerts are not implemented because GitHub Pages has no server-side scheduler in this project.

## Deploy
1. Unzip this package.
2. Upload the **contents of `findjobnow/`** to the existing GitHub Pages repository root, replacing the previous files.
3. Commit and push.
4. Open `https://rafattky-eng.github.io/findjobnow/` and refresh. On iPhone, close and reopen the Home Screen app; accept the update prompt or reload Safari.

Service-worker cache: `fj-v16.0.0`.

Copyright © 2026 Rafat Kotaki.
