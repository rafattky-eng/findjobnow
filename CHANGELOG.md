# FindJob Now V26.0.0 — Job Matching Repair + Smart Easy Apply

Targeted upgrade from V25.1.0. Design, navigation, PWA, EN/JP, tracker shell, and local-first storage preserved.

## Matching engine
- **Two-stage pipeline**: strict eligibility filter → relevance ranking.
- **Job levels** (multi-select): Low / Medium / High. User level overrides resume seniority.
- Executive Mode only when **High** is selected — never forced by 30+ years experience alone.
- `generateRecommendedJobTitles` no longer injects director/GM lists for every profile.
- `buildSearchKeywords` uses selected levels, categories, employment, locations only.
- `scoreJobMatch` uses title relevance, level alignment, location, employment; explains matches.
- `dedupeJobs` keeps multiple distinct roles per company (id or company+title+location).
- Stale results cleared when preferences / levels change.

## Smart Easy Apply
- Package: Resume (file hash) · Profile (name + email) · Application note.
- Readiness chips are honest (resume ≠ profile).
- Assisted workflow: copy note, copy profile, download resume, open employer page.
- No false “submitted” claims; opening a URL is not Submitted.
- Recruiter registration links clearly separated from applications.

## UI
- Level chips on Preferences; level badges + match reasons on job cards.
- Active filters bar + Clear Filters on Jobs.
- Tracker statuses expanded (Ready to Apply, Started, Submitted, …).

## Sources (honest)
- Greenhouse / Lever / Ashby public board feeds (where configured).
- Remotive / Jobicy (Japan-relevant remote).
- Optional Apify (user token) for Indeed JP / Baitoru.
- Japan Deep Search external links for LinkedIn, Indeed JP, GaijinPot, etc.
- **No** unauthorized scraping or claimed one-click API submit without backend credentials.

## Version
- App **26.0.0** · SW cache `fj-v26.0.0`
