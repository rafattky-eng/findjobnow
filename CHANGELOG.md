# V22.4.0 — Professional mode & Apply screen redesign

Found from the user's backup: a senior travel executive (Country Manager / Director / Operations Director, OTA + Tourism + Travel Agency experience) was shown "Partner Sales Director" at a software company because the old filter matched only the word "Director" and treated generic titles as having no industry. The Apply screen also offered Japanese part-time boards as the "second option".

1. **Industry detection** from resume text, skills, archetype and preferred roles (12 industries). Editable chips (tap to remove / add).
2. **Role + industry matching** for professional profiles. Tier 3 = role and industry match, tier 2 = industry match at manager level or with the right function (e.g. operations, business development), tier 1 = leadership role in another industry (Japan only, shown collapsed as "transferable").
3. **Professional queries**: role × industry in English and Japanese (e.g. "Country Manager travel", "カントリーマネージャー 旅行"). Only Indeed Japan is queried via Apify (Baitoru, a part-time board, is skipped). Remotive / Jobicy are searched with industry terms.
4. **Redesigned Apply screen** for professionals: search profile card → live matches (★ badges) → transferable roles → one-tap market search → employer directory. Part-time boards and the part-time keyword bar are hidden.
5. **One-tap market search**: Google Jobs (`ibp=htl;jobs`), LinkedIn, Indeed JP, GaijinPot, CareerCross, Daijob, Jobs in Japan, plus executive recruiters via site search.
6. Role-fit fix: "Country Manager" no longer matches every "manager" title.
7. Saved results from earlier versions are cleared once on update.

# V22.3.2

1. **Root-cause fix for unrelated jobs**: the no-resume results screen listed saved jobs with no role check, and older versions had saved unrelated jobs (e.g. Notion “Enablement” roles). A display-time relevance guard now runs on **every** screen (Apply now, no-resume results, part-time block).
2. **Stale data purge**: saved job lists from versions before 22.3.2 are cleared once on update and re-fetched with the relevance filter.
3. No-resume results: header shows real count, up to 120 jobs (max 2 per company), no 25-job cap.
4. Job-board results also match on company name (e.g. 旅行 companies); templates / search links are never listed as jobs.
5. Travel/Hotel roles also query extra travel-company ATS boards (best effort).
6. Service worker revalidates app files on every load; `app.js` URL is versioned so the new version loads without a hard refresh.
7. Version shown next to the live list header (v22.3.2) so you can confirm which build you are on.

# V22.3.1

1. **Relevance filter**: every job must match the selected role(s). ATS / remote-feed jobs need a title match; Indeed JP / Baitoru results need a title or description match. Unrelated roles (e.g. “Enablement Program Manager” for Travel / Tour) are dropped.
2. **Role families** (Travel/Tour, Hotel, Restaurant, Retail, Warehouse, Cleaning, Teacher, Caregiver, Engineer, Office) with Japanese + English synonyms (e.g. ツアーガイド, 添乗員, インバウンド, 旅行カウンター).
3. **More searches**: up to 6 role-specific Japanese keywords per Apify actor; Remotive/Jobicy searched with the role’s English terms; all selected roles are searched.
4. Relevant jobs rank first; legacy fallback is also relevance-filtered.
5. “Typical range” example card moved below real jobs, collapsed and labelled “not a live vacancy”; no duplicate list.
6. Clear tip when few jobs match, with a shortcut to Apify settings (needed for Indeed JP / Baitoru volume).
7. Hourly wage chip on board results; “unknown” work type shown as “Type not stated”.

# V22.3.0

1. **More real jobs, both flows**: `fetchRealJapanJobs()` runs
   Apify (Indeed JP + Baitoru) with up to 3 keyword variants
   per actor in parallel, plus connected ATS feeds
   (Greenhouse/Lever/Ashby/SmartRecruiters), plus
   Remotive/Jobicy fallback. Resulting pool can reach 120
   openings.
2. **No duplicate companies**: `dedupeAndRank()` removes exact
   `(company, title, location)` duplicates and caps each
   company at **2 roles**, keeping the list diverse.
3. **Resume upload and no-resume** both call
   `loadJobsAfterSetup()` and land on Jobs → Apply with the
   fresh pool.
4. **Part-time filter softened**: jobs with empty `workType`
   are kept, so strict filters no longer empty the feed.
5. Apply section header now shows `N jobs · M companies`.

# V22.2.3

1. Best-fit openings **up to 25**, **one job per company** (no duplicate employers).
2. No-resume / part-time: auto-merge **Apify (Baitoru/Indeed)** + public feeds into real openings; toast shows “N best-fit openings ready”.
3. Fast-path results: real jobs section first (up to 25); website search links only after.
4. Softer role matching for restaurant/retail/hotel/warehouse so service jobs are not filtered out.

# V22.2.2

1. **Find Jobs restored**: after resume analysis or no-resume / wizard finish, land on **Jobs → Apply now** and auto-fetch real openings.
2. Auto-refresh when opening Find Jobs if the list is empty or older than 10 minutes.
3. Work-type filter softened for part-time so public ATS feeds are not emptied (unknown types kept).
4. Senior junior-role hard-filter skipped when user wants part-time.
5. Apply section: real openings first; Japanese board search links second; full Search & check third.

# V22.2.1

1. **Fixed NaN% Match / Ready scores**: scoreJobMatch returns an object; filteredJobs was assigning the object to matchScore → Math.round(object)=NaN. Now extracts .score safely.
2. **A1 Best-fit openings**: limit raised from 5 → **15**.
3. **Bilingual keywords**: each JP keyword shows EN translation under it; tap chip to copy that keyword; Copy primary / Copy all buttons.
4. applyReadinessScore hardened against non-numeric matchScore.

# V22.2.0

1. Japanese-job-first: centralized JP_JOB_MAP (restaurant/retail/hotel/travel/warehouse/cleaning/teacher/office/caregiver/engineer) with multi-keyword variants per work type.
2. generateJpKeywords(role, workType, location) appends location (東京/大阪/新宿…); Restaurant+Part-time → ホールスタッフ アルバイト 東京 etc.
3. Tiered boards: Tier1 Indeed JP / バイトル / タウンワーク / マイナビバイト / 求人ボックス → Tier2 Yolo / GaijinPot / Jobs in Japan / Nippon Job → Tier3 LinkedIn / CareerCross / Daijob.
4. UI: Japanese keyword bar + copy button; real Apify jobs first; urgency boost for 急募/積極採用/大量募集/即日勤務/未経験歓迎.
5. Resume & no-resume paths both convert selections to Japanese keywords before search.

# V22.1.0

1. Apify integration: Baitoru + Indeed JP scrapers (run-sync-get-dataset-items). Token in localStorage `fj_apify_token`. Settings under Tools → Apify settings.
2. Japanese keyword mapping (ROLE_TO_JP + roleToJapanese): all JP board search URLs use Japanese queries for part-time roles.
3. Part-time result order: (1) 今すぐ応募できる求人 from Apify, (2) connected feeds, (3) もっと探す board links, (4) typical-range card. Loading state + missing-token message.
4. Privacy: token never leaves the device except to api.apify.com when the user searches. Results labelled 「バイトル/Indeedより取得」.
5. CSP connect-src allows https://api.apify.com. Footer bumped to v22.1.0.

# V22.0.0

1. Role → industry auto-suggestion (ROLE_INDUSTRY_MAP, suggestIndustriesForRole): top 2 pre-selected, hint + "Use X →" / "Choose different industry", always editable.
2. Part-time / hourly: extended job shape, renderPartTimeCard, filter row (All · Full-time · Part-time · Remote · Visa support). Wages not from a live feed are labelled "typical range".
3. No-resume fast path: role (easy-to-hire first) → work type → location + Japanese level → instant results (live feed, 6 board search cards, typical part-time card).
4. UX: First job in Japan guide, shift chips, near-me (TOKYO_AREAS), Tracker "Shift jobs" column, Trial-shift checklist in the Apply Wizard.

# V21.1.0

1. Default Application Note is auto-created from your CV/profile (EN or 日本語), fully editable in Jobs A3 and Tools.
2. One note for ANY job: {{role}} / {{company}} placeholders are filled per job on Copy, Open apply page and Apply Kit.
3. Missing-note warning now has "Create my default note now"; shows only when there is no CV/profile yet.
4. Readiness bug fixed: any job title used to give free note credit.

# V21.0.1 (JF21 audit fixes)

1. FIXED crash: buildJobRecommendations() used seniorX / JUNIOR_RE / EXEC_HIGH before their const declarations (ReferenceError) — declarations moved above first use, so senior role filtering and EXEC_HIGH roles now actually run.
2. Dashboard "Current Identity" no longer downgrades Executive Leader / Travel Executive to Travel Specialist / Operations Coordinator / Team Lead.
3. Arabic search pack now includes Embassy, 大使館, Middle East Trade, 中東 ビジネス, Government Relations.
4. Missing Default Note warning is now large, uses the spec wording, and has a "Write my note now" button that jumps to the A3 editor (warning hides once a note is typed).
5. Removed "Part-time Specialist" from senior backup roles.

# V21.0.0 (JF21)

1. inferArchetype → Travel Executive / Executive Leader from MD/Founder/travel+management
2. Expanded JUNIOR_RE + EXEC_HIGH role list for seniorX
3. Institutional A2 Arabic priority + embassy/Middle East search queries
4. scoreJobMatch +20 exp / +15 skills OTA / +25 Arabic-Middle East
5. Executive next-step rail + missing masterNote warning
