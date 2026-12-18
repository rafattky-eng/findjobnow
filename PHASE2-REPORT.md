# FindJob Now — V29 Phase 2 Report

**Version:** 29.0.0-phase2  
**Base:** 29.0.0-phase1  

## Completed
1. Removed sticky positioning from Filters bar → job results use full page without overlay.
2. Occupation classification engine (`classifyOccupation`) — title-primary, EN/JP.
3. `occupationPassesCategories` hard gate in `jobPassesFilters`.
4. Tech titles hard-excluded for non-technology category selections.
5. Empty-state messaging for category searches without inventing jobs.

## Mandatory test (static logic)
| Scenario | Expected | Status |
|----------|----------|--------|
| Category Restaurant; title "Software Engineer" | Excluded | Logic: OCC_TECH + serviceOnly gate |
| Category Restaurant; title "Restaurant Staff" / "ホールスタッフ" | Allowed if other filters pass | Logic: restaurant strong/title dict |
| Category Hotel; title "Hotel Front Desk" | Allowed | Logic: hotel dict |
| No category selected | Category gate skipped | Unchanged |

## Live feed note
Public feeds (Remotive/Jobicy/Greenhouse) still contain few Japan restaurant part-time listings. When none match, the UI reports empty honestly and points to Japan external search — it does **not** inject unrelated tech jobs.

## Not in this phase
- Japan domestic live APIs (Phase 3)
- Resume extraction overhaul (Phase 4)
- No-resume wizard rebuild (Phase 5)

## Deploy
Upload all files; SW `fj-v29.0.0-phase2`. Hard-refresh once.
