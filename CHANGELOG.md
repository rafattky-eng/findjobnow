# V34.6.0
- Added Greenhouse, Lever, Ashby and SmartRecruiters boards; removed moon, spotify, openai
- Apify Japan jobs feed (englishOk off) and token field
- Cross-source deduplication

# V34.5.1
- Fixed search crash introduced in 34.5.0 (SEARCH_IN_FLIGHT not defined)
- Fixed sideways overflow and doubled checkboxes on phones

# V34.5.0
- Exclusions off by default; all discovery modes on
- Verified ATS board list; per-source status and console logs
- Raw jobs kept, filter diagnostics, Reset filters
- Full search signature; results reused for 30 minutes

# V34.4.0
- Source errors are classified (no longer shown as empty), one retry
- Greenhouse descriptions fetched; longer Lever/Ashby text
- Tokyo/Japanese location aliases
- Search Diagnostics panel; collapsible settings rows
- Not yet done: new sources, Strict/Expanded/Broad modes, match re-weighting, presets, 10/10/10 layout

# Changelog — FindJob Now V34.1.0

## V34.1.0 — UI polish
- Profile fields: **Copy · Clear · Paste · Undo** on every editable field
- Header / bottom nav: stronger navy + gold chrome (readable in light & dark)
- Workflow step bar: solid navy strip (no washed-out blank band on light theme)
- Light theme cards and inputs: clearer borders and contrast
- Service worker `fj-v34.1.0` · script `app.js?v=34.1.0`

## V34.0.0 — Smart Career Tokyo
- Preference checkmarks (desired jobs, companies, unwanted roles)
- Expanded exclusions (tech support, customer support, routine service)
- Career interest scoring · schema 34 migration
