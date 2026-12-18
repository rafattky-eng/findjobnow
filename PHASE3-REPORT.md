# FindJob Now — V29 Phase 3 Report

**Version:** 29.0.0-phase3

## Why restaurant search was empty
In-app sources (Remotive, Jobicy, Greenhouse, Lever, Ashby) are international ATS/remote feeds. They almost never list Japan 飲食 アルバイト vacancies. Phase 2 correctly refused to show software jobs as restaurant matches. Empty was the honest outcome.

## Phase 3 solution
Without a licensed Japan job API or backend proxy (GitHub Pages frontend-only), the reliable path is **category-prefilled external searches** on real Japanese boards.

### Implemented
1. `japanSearchContext()` — builds JP/EN keywords from selected categories, locations, part-time/full-time (no Director/GM injection for restaurant).
2. `buildJapanExternalSearchLinks()` — Tier1 domestic + Tier2 international + Tier3 specialty.
3. `renderJapanExternalPanel()` on Jobs tab; emphasized when results empty.
4. `openJapanDeepSearch()` — modal picker, one tab at a time.
5. Empty state primary CTA: **Search Japan job boards**.

### Not claimed
- Live in-app scraping of Hello Work / Indeed JP / Townwork (CORS + ToS blocked).
- Backend API integration (requires infrastructure beyond GitHub Pages).
- "Verified" badges on external pages.

### Acceptance mapping
| Criterion | Status |
|-----------|--------|
| Actual vacancies vs homepages | External search URLs point at job search result pages |
| Sources identified | Panel labels each board + tier |
| Japanese titles handled | Keyword builder uses 飲食/ホール/ホテル etc. |
| Unavailable feeds clear errors | In-app Japan boards still status external_search_only |
| International remote not dominating domestic | Domestic Tier1 links listed first for restaurant/hotel |

## Deploy
Upload folder; SW `fj-v29.0.0-phase3`; hard-refresh.
