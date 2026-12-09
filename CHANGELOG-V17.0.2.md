# FindJob Now V17.0.2

## Fixes

1. **No invented Japan location**
   - Missing location data now remains `Not specified`.
   - SmartRecruiters records are filtered using explicit Japan-location evidence rather than accepting every response returned by the `country=jp` query.
   - This reduces false-positive Japan matches.

2. **More reliable source loading on mobile**
   - The app no longer starts every public job-board request at once.
   - Requests run through a 16-worker concurrency pool.
   - Each individual request has a 9-second timeout.
   - Existing per-source progress reporting and failure isolation are preserved.

3. **Clearer application destination labels**
   - Greenhouse, Lever, Ashby, and SmartRecruiters URLs are labelled as employer ATS application pages.
   - Jobicy and Remotive listings are identified as third-party listings whose employer apply route still needs confirmation.
   - Other destinations are labelled for employer-page verification.
   - Explicit Easy Apply evidence remains separate; ATS branding alone never counts as Easy Apply.

4. **Honest vacancy status**
   - Job cards state that a feed record is not proof the vacancy is still accepting applications.
   - Users are instructed to verify the employer page before applying.

5. **Version consistency**
   - App, manifest, service worker, README, and visible version are synchronized to 17.0.2.

## Not implemented in this release

- Multiple-resume Resume Vault.
- ATS API submission.
- Third-party form auto-fill or resume attachment.
- Browser extension for Chrome, Edge, or Safari.
- Full live-feed integrations for LinkedIn, CareerCross, Daijob, GaijinPot, or Jobs in Japan.

These remain separate development work and cannot be honestly represented as complete in a static GitHub Pages PWA.
