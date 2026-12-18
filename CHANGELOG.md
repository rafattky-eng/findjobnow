# FindJob Now v29.0.0-phase1

## v29.0.0-phase1 (Phase 1 — Search confirmation & stabilization)
- **Re-search** opens a confirmation panel listing all active criteria. Network fetch starts only after **Confirm & Search**.
- **Edit** opens preferences. Buttons: **Save Changes** (no search), **Review & Search** (save + confirmation panel), **Cancel**.
- **Clear** asks for confirmation. Clears filters only — resume, profile, tracker, bookmarks, and application notes are kept. After clear, returns to preferences.
- All previous auto-search entry points (Home Find Jobs, empty state, Sources, Portals, categories) now go through the same confirmation flow.
- In-flight searches are aborted when a new confirmed search starts (`AbortController` + sequence guard).
- Sticky filter bar from v28.3 preserved (no overlap with results).
- Branding, EN/JP, PWA, local storage, tracker, import/export preserved.

**Not in this phase (later phases):** Japan-first feeds, strict restaurant occupation filter rewrite, full resume extraction overhaul, no-resume wizard rebuild, new match scoring.

## v28.3.0
- Jobs page: compact sticky filter bar (Re-search / Edit / Clear) with solid background and correct top offset under header + workflow steps.
- Sources health moved below the sticky bar.
- Measured `--wf-h` for accurate sticky positioning on iPhone.
