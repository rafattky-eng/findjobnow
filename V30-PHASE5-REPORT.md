# FindJob Now V30.1.0 Review & Validation

## Applied
- Selectable UI controls for discovery mode, job level, location and guided wizard choices now use `.chk-item` and `.on` state.
- Removed legacy `.chip.on` selection styling; retained `.chip` for display tags and metadata.
- Expanded restaurant occupation title dictionary with requested Japanese part-time vocabulary.
- Unknown occupation is treated permissively for non-technology category selections.
- Category occupation hard-filter is bypassed when no resume/profile exists.
- Related-match fallback reruns filtering without occupation category gate and displays “No exact matches — showing related jobs”.
- Added Townwork Apify actor integration using configured local token, keyword and selected area; mapped title/company/wage/employment type/url/station fields.
- Missing token surfaces the required Townwork token message.
- Service worker same-origin behavior uses network-first with cache fallback and default cache mode; CDN requests check cache first and fetch with no-cors when needed.
- Updated app display/service-worker cache version to V30.1.0.

## Validation performed
- `node --check app.js`: PASS (syntax validation).
- ZIP integrity (`ZipFile.testzip`): PASS.
- Confirmed Townwork integration and revised service worker exist in packaged files.
- Confirmed selectable data-attribute controls are no longer rendered with `.chip`.

## Important limitations / follow-up
- Live Townwork data fetching cannot be verified without the user's valid Apify token; actor response fields may vary over time and external actor availability/cost is controlled by Apify.
- Browser runtime interactions and remote API response quality were not end-to-end tested in this environment.
- Existing CSS still has layered declarations for `.job-card` (styles.css original lines 336, 1085, 1168) and `.nav-bottom` (431, 1366); these are cascading refinements/overrides. They should be consolidated carefully in a visual QA pass rather than deleted blindly. `.next-pointer` is at line 677 and `.next-engine` at 753; the latter selector's related child rules remain scoped separately.
- No UI redesign was made.
