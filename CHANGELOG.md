# FindJob Now v29.0.0-phase5

## v29.0.0-phase5
- **Critical fix:** Resume analysis crashed with `Can't find variable: generateRecommendedJobTitles` — restored `LEVEL_PATTERNS`, `classifyJobLevel`, `selectedJobLevels`, `generateRecommendedJobTitles`.
- **Phase 5 no-resume wizard (6 steps):**
  1. Job category (mandatory, multi-select)
  2. Location (Tokyo wards + major cities + Remote + Anywhere Japan)
  3. Employment type
  4. Experience level
  5. Language requirement (no assumed Japanese level)
  6. Confirmation → Review & Search (opens Phase 1 confirm modal; no auto-fetch)
- User selections drive filters; no injected travel/executive keywords for restaurant searches.
- Restaurant preferred-role titles added for low/medium levels.

## v29.0.0-phase4
- Structured resume analysis, field status, edit preservation.

## v29.0.0-phase3
- Japan external discovery panel.

## v29.0.0-phase2 / phase1
- Occupation matching; search confirmation.
