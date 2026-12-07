# FindJob Now V9.7.1

**Release date:** 8 December 2026

## Problem fixed
Feed matches often showed **“No Japan-eligible results”** because public APIs (Jobicy / Remotive / ATS boards) rarely list Japan visa-friendly roles. Users were left without a clear path to real openings.

## Solution
### 1. Recommended jobs for you (after resume analysis)
New section on **Dashboard** and on the **empty Feed matches** screen:

| Tier | Meaning | Count |
|------|---------|-------|
| **High match** | Strong overlap with resume skills / experience / language | ~12–14 roles |
| **Medium match** | Related / transferable options | ~12 roles |
| **Lower match** | Backup options | ~12 roles |

Each role title links to **real Japan job-board searches**:
- GaijinPot
- CareerCross
- Daijob
- Jobs in Japan
- LinkedIn Japan
- Indeed Japan

Recommendations are driven by resume text + skills + selected role (customer success, engineering, hospitality, teaching, marketing, HR, finance, travel, etc.).

### 2. Stronger empty-state path
When feeds return zero Japan hits, the app now:
- Explains clearly that feeds ≠ the full Japan market
- Shows the High/Medium recommendation block immediately
- Offers one-tap board searches for the active role

### 3. Honesty preserved
- No fake vacancy cards or invented company listings
- Role recommendations are searchable titles, not “guaranteed open jobs”
- User still applies on the employer / job-board site

### Technical
- Builds on V9.7.0 guided UX (Next Step, Apply Wizard, trust badges)
- Cache version `fj-v9.7.1`
