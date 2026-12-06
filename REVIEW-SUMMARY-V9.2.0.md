# FindJob Now — Review Summary

**Review date:** 6 December 2026  
**Reviewed baseline:** uploaded `FindJobNow-V9.1.2.zip`, `UjobFdec6.txt`, the public GitHub repository source, and the deployed GitHub Pages page.

## 1. What the original instruction file got right

`UjobFdec6.txt` correctly prioritizes honest application language, explicit visa/Japanese-language states, better handling of the CV file, more useful tracking, and an in-app way to hide bad listings.

Its strongest recommendation is to stop implying that a button submits an application when it only prepares text and opens an external page.

## 2. What the actual V9.1.2 code already had

The code already contained more than a basic shell:
- English/Japanese PWA and local resume analysis.
- Japan eligibility filtering for selected public feeds.
- Jobicy APAC/Anywhere, Remotive and selected Greenhouse employer-board feeds.
- Feed source response counts, error reporting and cache status.
- Separate Japan job-board / employer career links.
- Saved, applied, interview, offer and rejected tracker columns.
- Follow-up templates and reminders.
- Backup/restore and local link hiding.

The existing Japan filter also rejected a generic remote listing unless the returned job text supported Japan eligibility. That behavior was retained.

## 3. Gaps and risks confirmed in the code

- The main job action still said "Apply now" even though it copied a note and opened the vacancy page.
- "Real listing" / verified-vacancy wording was stronger than the feed evidence supported.
- Visa support was represented as a simple Boolean, so No and Unknown were not separated.
- Japanese language requirements were not consistently shown separately from the language of the listing page.
- The "No Japanese needed" filter could include jobs whose Japanese requirements were simply not stated.
- A profile-derived Japan readiness badge appeared on vacancy cards, which could be mistaken for job-specific requirements.
- The original PDF was stored as Base64 in localStorage.
- A job-level report control did not transmit a report; it only hid a listing locally.
- External job-board links and some company-directory descriptions implied a wider range of confirmed apply, language or visa conditions than could be established from the app data.
- Service-worker changes could reload an already-open PWA without asking first.
- The ATS-like tool was a local keyword comparison, not an employer's actual ATS.

## 4. What changed in V9.2.0

- Renamed the vacancy action to **Prepare application**, clarified the manual submission step and opened the job page directly during the user's tap to reduce mobile popup blocking.
- Renamed/clarified external site actions as board navigation, not submission.
- Cards identify results as public-feed results and tell users to check the employer page for vacancy status.
- Added Visa Yes / No / Unknown and explicit Japanese-language requirement states.
- Made the "No Japanese needed" filter require an explicit statement that Japanese is not required.
- Removed the ambiguous profile-derived Japan Ready / Needs N3 / Visa Challenge badge from vacancy cards.
- Kept previous feed results visible when every provider fails.
- Moved original resume bytes to IndexedDB when available; added migration from the old Base64 storage.
- Preserved the original file in JSON backups where it can be read from IndexedDB, and restore it where possible.
- Made Start over remove the stored CV file as well as reset app state.
- Made job and job-board hiding clearly local-only; no remote report is claimed.
- Aligned the follow-up default to seven days.
- Asked before refreshing an already-controlled PWA after a service-worker update.
- Relabelled the resume ATS-style helper as a Resume keyword check and disclosed that it is not the employer's actual ATS.
- Reframed company-directory cards as employer research leads, not confirmation of hiring, English use or visa sponsorship.
- Removed stale "checked" timestamps from job-board links.

## 5. Recommendations deliberately not implemented yet

### Do not add an unmaintained static vacancy list
The proposal to preload 30–100 supposedly verified jobs was not applied. Without ongoing vacancy-by-vacancy verification, it would age into a misleading list. A curated database is recommended only when every record carries a source URL, checked date, expiry and re-check process.

### Build evidence-backed company insights next
An insight should include the exact claim, official source URL, date checked and whether it applies to the company generally or one vacancy. Unknown claims should remain Unknown.

### Add actual reminders only with a real delivery mechanism
The existing follow-up card is a local reminder. Email sending, push notifications or calendar scheduling must not be simulated; they require a real connected service or downloadable calendar file.

### Broaden job coverage transparently
Prefer allowed public feeds and official employer vacancy endpoints. Keep job-board search shortcuts separate. Do not scrape sources whose terms, CORS or other controls do not permit it.

## 6. Live deployment status

The public GitHub Pages page displayed version **v9.1.2** when checked on 6 December 2026. V9.2.0 has been built as a ZIP package but has **not** been committed or uploaded to the live repository. The published page will remain unchanged until the package is deployed.

## 7. Remaining real-device checks

Static and Node-based checks passed (see `TEST-REPORT-V9.2.0.md`). The package still needs a live iPhone Safari / Home Screen PWA check for PDF upload, IndexedDB retention, backup download/restore, clipboard permission, external-tab behavior and service-worker update prompts. Live feed availability also changes over time and was not represented as verified by these static tests.
