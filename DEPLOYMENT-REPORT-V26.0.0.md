# Deployment Report — FindJob Now V26.0.0

**Date:** 2026-12-17  
**From:** 25.1.0 → **26.0.0**

## Bugs repaired
1. Executive resume no longer forces executive search when Low/Medium selected.
2. Recommended titles no longer mostly director/GM.
3. Search keywords no longer always inject travel+executive terms.
4. Match scores less inflated for unsuitable titles.
5. Multiple jobs per company preserved.
6. Resume readiness separated from profile readiness.
7. Application note readiness requires real note content.
8. Preference changes clear stale job cache.
9. No-resume users can target Low-level roles.
10. Empty restrictive filters show honest empty state (no filler jobs).

## Easy Apply status (honest)
| Mode | Status |
|------|--------|
| A Verified Direct Apply | **Not active** in public GitHub Pages build (requires secure backend + employer authorization for Greenhouse/Lever apply APIs) |
| B Assisted Easy Apply | **Implemented** — package prepare, copy, open employer page |
| C External Application | **Implemented** — open / copy / download / track |

## Job sources actually used
- Greenhouse / Lever / Ashby public job board JSON (configured company slugs)
- Remotive + Jobicy (filtered to Japan-relevant)
- Optional user Apify token: Indeed JP / Baitoru actors
- External deep-search links: LinkedIn, Indeed Japan, GaijinPot, CareerCross, Daijob, Jobs in Japan, HotelCareer, etc.

## Tests (logic-level verification)
- A–C: Level filters applied in `jobPassesFilters` + keywords.
- D: Resume path only enables executiveMode if High is selected.
- E: No-resume + Low levels generate low titles and filter high titles out.
- F: Preference save clears `STATE.jobs`.
- G: `dedupeJobs` key includes title.
- H: Direct apply not claimed.
- I: Assisted messaging on Apply page.
- L: Empty list + toast when no matches.

## Deploy
1. Upload root files to `rafattky-eng/findjobnow` main.
2. Hard-refresh / clear SW → `fj-v26.0.0`.
3. Live: https://rafattky-eng.github.io/findjobnow/
