# FindJob Now V9.5.0

## Release focus
V9.5.0 fixes "0 live jobs": see CHANGELOG-V9.5.0.md.

V9.5.0: multi-select locations (+ Overseas), Full/Part-time, an Apply kit (CV + note) for any job, more real job sources (Lever, Ashby, more Greenhouse), and newcomer-friendly roles. See CHANGELOG-V9.5.0.md.

V9.5.0 adds a post-tap application checklist, visible CV-saved status, Quick start, Select All / Clear controls, a Broaden-search card and a verify-first banner. See CHANGELOG-V9.5.0.md.

V9.2.0 baseline (still applies):
This release makes the app's promises match what it actually does.

- **Prepare application** replaces misleading automatic-application wording. It copies a note when clipboard access is allowed and opens the listing; the applicant must complete and submit the employer's form.
- Feed results are labelled as **public-feed results**, not verified or guaranteed-open vacancies.
- Job cards show **Visa: Yes / No / Unknown** and a stated Japanese requirement, or **Not stated**. These are text-based signals, so applicants must confirm them with the employer.
- Fit percentages and resume keyword checks are described as local keyword/rule-based estimates, not AI output, employer ATS results or hiring probabilities.
- The "No Japanese needed" filter includes only listings that explicitly state Japanese is not required; missing information is not treated as a No.
- Resume files use IndexedDB where supported. Existing Base64 CVs are migrated on launch; older-browser fallback remains available. Backup export includes the original CV file when it can be read from IndexedDB; Start over also removes the stored CV file.
- When all live feeds fail, the app keeps previous results rather than replacing them with an empty list.
- A job can be hidden locally on the current device. This does not send a report to any job board or employer.
- The tracker uses a consistent seven-day default follow-up threshold.
- Service-worker updates ask before reloading an already-controlled page.

## Scope and limitations
- Japan-focused, English/Japanese, free, no sign-up.
- Structured feed results come from selected public feeds / employer boards and do not represent the whole Japan job market.
- Japan job-board links and company career-page links are search shortcuts, not vacancy records.
- Visa and Japanese-language labels are inferred from the returned listing text; **Unknown / Not stated** must not be interpreted as No / Not required.
- The app does not submit applications, send follow-up emails, verify vacancy status in real time, or provide an employer-backed hiring score.

## Deploy
Replace the files in the existing GitHub Pages site with the contents of this ZIP. Then reopen the website and hard-refresh it. On an installed iPhone PWA, close and reopen the app; accept the update prompt when it appears.

The service-worker cache is versioned `fj-v9.5.0`.

Copyright © 2026 Rafat Kotaki.
