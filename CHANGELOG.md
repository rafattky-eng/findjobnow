# FindJob Now v30.0.0-phase5

## Phase 5 — Duplicate control
- Vacancy identity key (URL path, source id, or company+title+location)
- Cross-feed vacancy dedupe before company grouping
- **Group by Company** vs **Show Individual Jobs** toggle
- `jobsFlat` preserves pre-group list so individual mode does not lose positions
- Tokyo / Recommended / Strong / Possible sections do not repeat the same vacancy
- Distinct titles under one employer remain under “other positions”

## Phase 4 (already shipped)
- Assisted Apply / no misleading Smart Apply

## Clarification
User request “Phase 5 application redesign” maps to Phase 4 in JFV30; this build is JFV30 Phase 5 (duplicates).

## V30.1.0
- Unified interactive selection controls on `.chk-item`.
- Improved non-resume/unknown-occupation visibility and related-match fallback.
- Added Apify Townwork scraper integration when part-time/hospitality selected.
- Updated service-worker network-first cache behavior for same-origin and CDN requests.
