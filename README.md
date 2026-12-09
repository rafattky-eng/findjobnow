# FindJob Now V17.0.2

Japan-focused, mobile-first job discovery and application-preparation PWA. Free, no sign-up, local-first.

## V17.0.2 — source accuracy and mobile reliability

- Corrected missing-location handling: a vacancy with no location is no longer silently treated as Japan-based.
- SmartRecruiters results must pass the same explicit Japan-location check as other sources.
- Feed requests are processed in a bounded pool (16 at a time) instead of launching the entire board list simultaneously; individual requests time out after 9 seconds.
- Job cards distinguish employer ATS application destinations from third-party aggregator listings.
- Job cards explain that a live feed record is not a guarantee that an employer is still accepting applications.
- Synchronized app, manifest, service-worker, and displayed version to 17.0.2.

## Current capabilities

- Master Application Profile and reusable application note, stored in localStorage (the supplied plan's IndexedDB requirement is not yet met).
- Primary resume upload and local resume text analysis.
- Job-specific application preparation, CV download, note copy, email preparation, and application tracking.
- Public feed sources: Jobicy, Remotive, Greenhouse, Lever, Ashby, and SmartRecruiters company boards.
- Employer ATS-hosted job pages are linked directly where the source supplies them.
- Easy Apply is only flagged when the listing itself contains an explicit Easy Apply signal. An ATS brand alone is not enough.

## Important limitations — do not mistake roadmap for shipped features

- The current release does **not** include a multi-resume Resume Vault.
- It does **not** submit applications through Greenhouse, Lever, Ashby, SmartRecruiters, or other ATS APIs.
- It does **not** automatically fill third-party forms or attach a resume in another website.
- It does **not** include the V18 Chrome/Edge/Safari browser extension.
- LinkedIn, CareerCross, Daijob, GaijinPot, and Jobs in Japan are search destinations, not integrated live vacancy feeds in this static build.
- Feed records can become stale or be withdrawn. Open the employer page and confirm the vacancy is still open, the location and work eligibility are correct, and the application form accepts submissions.
- “Easy Apply” is an evidence signal, not a guarantee of a one-click workflow. Final submission always remains under the user's control.

## Privacy and safety

- Resume and profile data remain in browser storage on the user's device.
- Never enter passwords or payment details into the app.
- Never submit an application without reviewing the destination, answers, and attached resume.

## Deploy to GitHub Pages

1. Unzip this package.
2. Open the `findjobnow` folder.
3. Upload the **contents** of that folder to the root of the existing `findjobnow` GitHub repository, replacing the previous files.
4. Commit and push.
5. Open https://rafattky-eng.github.io/findjobnow/ and refresh. On iPhone, close and reopen the Home Screen app or reload Safari to activate the new service worker.

Service-worker cache: `fj-v17.0.2`.

Copyright © 2026 Rafat Kotaki.
