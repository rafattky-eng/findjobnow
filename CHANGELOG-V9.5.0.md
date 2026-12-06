# FindJob Now V9.5.0 — Changelog (6 December 2026)

## Fix: "54/58 sources responded but 0 jobs"
Cause: every Japan-located listing was thrown away unless its title matched your selected roles. The connected feeds are mostly tech/remote employers, so non-tech roles (travel, hospitality, etc.) matched nothing.
- Japan-eligible listings are no longer discarded. Role matches are shown first; everything else appears under **More jobs in Japan from the feeds** (still real listings, clearly separated; "Show more" for the rest).
- **Feed status now explains the numbers**: Japan jobs found → after your location → after work type → matching your roles.
- If Part time (or Full time) hid jobs, a **Show all work types** button appears.
- Shorter status messages (long ones covered the screen on phones).

## More sources
- Jobicy Japan feed, SmartRecruiters (country=JP) for Visa, Bosch, Ubisoft, LVMH, Sodexo, Equinix, and extra Greenhouse boards (moon, The New York Times, Klook, TableCheck). Unavailable boards fail harmlessly.
- Hello Work (official Japanese government job service) added to boards and Part-time links.

## Unchanged
- Japan eligibility is never inferred from "Remote" alone; no fake jobs; Apply kit and all V9.4.0 features retained. Cache: `fj-v9.5.0`.
