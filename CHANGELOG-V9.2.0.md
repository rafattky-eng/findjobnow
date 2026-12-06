# FindJob Now V9.2.0 — Changelog

Release date: 6 December 2026

## Trust and application flow
- Replaced misleading universal "Apply Now" wording with "Prepare application".
- The action opens the vacancy page on the direct tap and copies a note when clipboard access is available.
- Clarified that the applicant must submit the employer's form.
- Email preparation creates a draft with no recipient; the applicant adds the address and sends it.

## Job-result transparency
- Replaced "Real listing" / "Verified vacancies" language with public-feed result terminology.
- Added explicit vacancy-status disclaimer.
- Visa status now distinguishes Yes, No and Unknown based on listing text. Ambiguous mentions such as a bare “visa sponsorship” phrase or “may be considered” remain Unknown.
- Japanese requirement now distinguishes a stated JLPT / language requirement from Not stated.
- Full returned descriptions are scanned for visa and language signals; the card display text remains shortened.
- If all sources fail, the previous feed results are preserved and marked as stale.
- Individual jobs may be hidden locally; the UI says no report is transmitted.

## CV and PWA reliability
- Stores original CV files in IndexedDB where supported.
- Migrates legacy Base64 CV files to IndexedDB on app launch when possible.
- Keeps a small compatibility fallback for browsers without usable IndexedDB.
- Added confirmation before reloading when a new service worker takes control of an already-controlled page.
- Updated service-worker cache version to `fj-v9.2.0`.

## Tracker
- Standardized the default follow-up threshold to seven days.

## Known limitations
- Job feeds do not cover all Japan vacancies and do not prove a vacancy is still open.
- Japan job-board links are search shortcuts, not verified vacancy records.
- Visa and language signals are keyword-based and should be confirmed with the employer.
- Fit % remains a local rule-based estimate, not AI or hiring probability.
- The app does not submit applications, send employer emails or send reminders.

## Files
- `app.js`
- `index.html`
- `manifest.webmanifest`
- `sw.js`
- `README.md`
- `FindJobNow-V9.2.0-Updated-Instructions.txt`
- existing icons and styles
