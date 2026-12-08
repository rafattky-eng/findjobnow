# FindJob Now V9.9.0

**Release date:** 8 December 2026

Implements the redesign goals from the project review (JFU777): prioritise real active jobs, multi-factor ranking, Easy Apply / freshness / company quality / interview-chance scoring, clearer job cards, and foreigner-focused dashboard sections.

## Ranking & discovery

- **New final ranking formula**
  - 30% Resume Match
  - 20% Interview Chance
  - 15% Easy Apply
  - 15% Visa Support signal
  - 10% Freshness
  - 5% Japanese-requirement fit
  - 5% Company Quality
- Real role-matched jobs still surface first; within that group the multi-factor score decides order.
- Low-value jobs (commission-only, unpaid internships, very old listings) are filtered out before ranking.

## New scores on every job

- **easyApplyScore** — Greenhouse / Lever / Ashby / SmartRecruiters / LinkedIn-style boards score highest.
- **freshnessScore** — 0–3 days = 100 … 30+ days = 10.
- **companyQualityScore** — foreigner-friendly company list + visa / English signals.
- **interviewChance** — derived probability with labels: Very Strong / Strong / Possible / Long Shot.

## Job card redesign

Cards now prioritise decision data:

- Match % · Interview chance % · Easy Apply score · Final rank
- Visa status · Japanese level · Days posted · Source
- Easy Apply badge when score ≥ 80

## Filters

- New **Easy Apply** filter chip.
- Existing Visa / No Japanese / Remote / 60%+ filters retained.

## Dashboard

New smart sections when jobs are loaded:

1. Recommended jobs (top final-rank)
2. Easy Apply jobs
3. Visa sponsorship signals

## Semantic matching

Expanded ROLE_SYNONYMS for Travel, Customer Success, and Technology groups so similar titles cluster together (e.g. Travel Operations Manager ↔ Tour Coordinator ↔ Destination Specialist).

## Japanese requirement detection

Clearer labels: English only / not required, Basic, Conversational, Business/fluent, Native, plus JLPT N1–N5 (and preferred variants).

## Cache

Service worker version: `fj-v9.9.0`

## Scope reminder

- Scores remain local rule-based estimates, not AI predictions or employer guarantees.
- Visa and Japanese labels are text signals; always confirm on the employer page.
- Applications are still prepared on-device; submission happens on the employer’s site.
