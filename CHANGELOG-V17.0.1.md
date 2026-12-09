# FindJob Now V17.0.1

## Matching quality fix (response to irrelevant results)

### Problems fixed
- Localization / language-pair jobs (e.g. “English to Ukrainian Review Lead”, “English to German Review Lead” at Welo Global) were shown for **Travel** targets with a false “Matches your target role: Travel” label.
- Global remote multi-country listings that only mentioned Japan among 30+ countries passed the Japan filter.
- Ranking under-weighted role fit, so weak matches could rank above real ones.
- Fit ≥ 40 used to **force** the user’s top role onto unrelated jobs.

### Changes
1. **Removed forced role assignment** — roles are only kept when `jobRelevantTo` truly matches.
2. **Stricter Japan eligibility** — multi-country mega-lists (Argentina, Australia, … Japan, … Vietnam) are rejected unless Japan/Tokyo is primary.
3. **Tighter `jobRelevantTo`** — single-token roles like “Travel” require a title hit and reject pure localization / language-pair titles.
4. **Domain mismatch penalty** in `jobFit` (−55 for language-pair / localization when target family is travel/ops/support/sales).
5. **Minimum fit filter** — default drop below ~42 fit (unless Easy Apply + Japan and ≥28).
6. **Reweighted `finalRankScore`** — role fit is now 40% of the rank (was effectively near zero).

### Expected result
Travel / tourism / operations users should see far fewer (ideally zero) “English to X Review Lead” style jobs. Remaining results should be closer to Japan-focused travel, hospitality, ops, and true Easy Apply listings from ATS boards.

### Still limited by data sources
Live feeds remain Jobicy, Remotive, Greenhouse, Lever, Ashby, SmartRecruiters. CareerCross / Daijob / GaijinPot / LinkedIn Easy Apply stay as **search shortcuts** (not scraped vacancy rows). More Japan travel inventory requires those boards or future partnerships.
