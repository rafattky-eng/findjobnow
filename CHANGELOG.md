# FindJob Now V27.0.0 — Stronger Search + Company Dedup + Smart Apply + Filter Refresh

## Search
- Expanded Greenhouse / Lever / Ashby company tokens (Japan-relevant + global tech/travel).
- HTML board fetchers for GaijinPot, CareerCross, Daijob, Jobs in Japan (try/catch; often CORS-blocked in browser — shown in source health).
- Apify only when results &lt; 5 and token present.
- Source health indicator on Jobs page.

## Company dedup
- One card per normalized company name.
- Best-matching position + expandable “+N other positions”.
- Tracker save labeled by company.

## Matching
- Hard-filter HIGH titles when only Low/Medium selected.
- Unclassified score −20.
- Simplified score: base 50, title +15/+8, level +12/−20, location +10/−15, employment ±, company priority +5, cap 95.
- Category hard-filter when description &gt; 40 chars without category signal.

## Smart Apply
- Copy All Application Fields + per-field copy (Name, Email, Phone, Note).
- Readiness checklist unchanged (honest).
- Greenhouse URLs get `?embed=true` hint when possible.

## Filters
- Save & Re-search Now on Preferences.
- Jobs sticky filter bar: Edit / Re-search / Clear.
- Yellow “Filters changed. Tap Re-search.” when signature drifts.

## Version
App **27.0.0** · SW `fj-v27.0.0`
