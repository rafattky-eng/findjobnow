# FindJob Now V10.0.0
Goal: fewer, better, non-repeating results that fit any uploaded resume (not tied to one person or industry).

## Resume analysis (generic)
- Experience years from the union of work date ranges (education lines excluded, overlaps not double counted); cap raised 25 -> 50.
- Language detection with levels for any language (Native/Fluent/Advanced/Intermediate/Basic, JLPT N1-N5). "Japanese: Advanced" now shows instead of a dash.
- Residency/nationality detected from the CV (Japanese national, permanent resident, spouse). Visa weight is ignored in ranking unless sponsorship is needed.
- Seniority detection (executive / senior / mid / junior). Large skill taxonomy (+ the resume's own Skills/Core Competencies section is read directly).
- Name detection ignores titles such as "Curriculum Vitae". New strengths: executive/owner, multilingual, entrepreneurship, years of experience.

## Roles & ranking
- Role categories are scored by how strongly the resume matches them; the top 4 are blended (round-robin), so one category cannot crowd out others.
- Experienced candidates never receive entry-level defaults (front desk, clerk, cleaning, Eikaiwa...). Backup tier = flexible work in the same field.
- New ranking: 40% match, 15% interview chance, 15% freshness, 15% Japanese fit, 10% company quality, 5% easy-apply (visa 20% only when sponsorship is needed).

## No repeated links
- One link registry per screen: the same URL is never shown twice. Links you open are remembered for 7 days and moved into "Already opened this week".
- Recommendations: top 5 roles x 3 targeted boards (was ~230 board links); the rest are collapsed.

## Process
- 6 clear steps: Profile -> 3 target roles -> Top 10 picks -> tailored application -> recruiter outreach -> track & follow up.
- Jobs opens on "Feed matches" showing the Top 10 (Show all on demand). Daily goal changed from 25 to 3-5 quality applications.
- Next-step card no longer overflows on small phones.

## Not changed
Public feeds, privacy model (CV stays on device), PWA, EN/JP. The app still does not submit applications.
