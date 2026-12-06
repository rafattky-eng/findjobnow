# FindJob Now V9.2.0 — Test Report

**Date:** 6 December 2026

## Passed checks

- `node --check app.js`
- `manifest.webmanifest` parses as valid JSON.
- Manifest version, app constant, footer and service-worker cache all identify V9.2.0.
- Every local asset referenced by `index.html` exists in the release folder.
- JavaScript visa detector tests:
  - explicit sponsorship available → Yes;
  - employer says it does not sponsor → No;
  - explicit “not offered” / “not provided” → No;
  - bare mention of visa sponsorship, “may be considered” or vague assistance → Unknown.
- Japanese-language detector tests:
  - JLPT N3 required → N3;
  - JLPT N2 preferred → N2 preferred;
  - Japanese not required / English only → Not required;
  - no language statement → Not stated.
- Japan eligibility filter tests:
  - Tokyo, Japan → eligible;
  - Remote worldwide with no Japan evidence → rejected;
  - Remote worldwide with explicit Japan eligibility → eligible.
- Visa filter includes only explicit Yes.
- "No Japanese needed" filter includes only explicitly not-required roles; Unknown and stated JLPT requirements are excluded.
- A listing whose visa statement appears after the first 600 display characters is still classified by the full description.
- Backup/restore edge cases were code-reviewed so a failed new upload or backup without a CV cannot accidentally expose an older stored CV as the current one.
- Job-card render smoke test confirms public-feed wording, Visa Unknown, Japanese Not stated, Prepare application and a manual-submission explanation.
- Job card no longer displays the profile-based Japan Ready / Needs N3 / Visa Challenge badge.
- Static wording check confirms no "Apply Now", "Apply now", "Real listing", "Verified vacancies" or "Report broken" claims remain in the application source.

## Not tested in this environment

- Actual iPhone Safari upload / IndexedDB behavior.
- Actual iPhone Home Screen PWA lifecycle and service-worker prompt.
- Live third-party API availability / CORS behavior on every feed.
- Real-world clipboard and external-tab behavior for all mobile browsers.
- A round-trip backup on multiple physical devices.

These items need to be tested on the target browser/device before public deployment.
