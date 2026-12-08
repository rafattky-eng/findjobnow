# FindJob Now V11.0.0

## Fixed: "80 jobs found, 0 match your roles"
- Feed jobs were only matched by literal role words in the title, so "Inbound Tourism Manager" matched nothing among tech-heavy feeds.
- New resume-fit engine: every feed job gets a Fit % from (1) your top roles, weighted by priority, (2) the field of the role/skills (travel, tech, data, marketing, sales, finance, ops, support, HR, design, education, language, health), (3) skills found in the description, (4) seniority, (5) Japanese-language gate, (6) freshness. Works for any resume.
- Jobs below 40% are no longer shown as matches; if fewer than 3 strong matches exist, the closest partial matches (25-39%) are shown separately and clearly labelled.
- Added travel / hospitality employer boards (unavailable boards are skipped automatically).

## Redesigned Find Jobs: two sections
1. Apply now - real openings ranked by Fit %, each with one button (Apply now - CV + note ready), plus "Apply online with your CV" (LinkedIn, Indeed, GaijinPot, CareerCross, Daijob, Wantedly, WORK JAPAN ... one search per role) and the default application note.
2. Search & check - everything that needs opening and checking: Google Jobs, recruiters/agencies, startups/SMEs/Hello Work, Tokyo public. Sites already listed in section 1 are not repeated.
- Old tabs (plan, interview prep, company list) remain under "More tools".

## Fewer selections
- After upload: roles are chosen automatically (top 3), the app opens Apply now and starts the live check by itself. No wizard, no filters.
