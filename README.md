# FindJob Now V17.0.0

Japan-focused, mobile-first job discovery and application tracking PWA. Private, free, no sign-up.

## V17.0.0 — Smart Apply foundations
- **Master Application Profile** (name, email, phone, location, nationality, visa, LinkedIn, portfolio, preferred locations/roles) with completion score.
- **Default Application Note / Master Cover Letter** — write once, reused as base for job-specific notes.
- **Apply Readiness Score** shown in Smart Apply Kit and Apply Wizard.
- Profile & Note editor under Tools. All data stays on the device.
- Continues V16 ranking, Easy Apply evidence rules, visa signals, filters, and tracker.

## Important rules (unchanged)
- The app **never** auto-submits applications.
- You always review the note, download your CV, and submit on the employer’s site.
- No server storage of your CV or profile.

## Sources and limitations
Public Jobicy, Remotive, Greenhouse, Lever, Ashby and SmartRecruiters feeds. Not a complete index of CareerCross, Daijob, LinkedIn, GaijinPot or Jobs in Japan. Listings require employer-page verification.

Direct ATS API apply and browser-extension one-click fill remain roadmap items (see CHANGELOG-V17.0.0.md and the JFU16-17-18 plan).

## Deploy
1. Unzip this package.
2. Upload the **contents of findjobnow/** to the existing GitHub Pages repository root, replacing the previous files.
3. Commit and push.
4. Open https://rafattky-eng.github.io/findjobnow/ and hard-refresh. On iPhone, close and reopen the Home Screen app; accept the update prompt or reload Safari.

Service-worker cache: fj-v17.0.0.

Copyright © 2026 Rafat Kotaki.
