# FindJob Now PWA V22.3.2

## Highlights
- **Find Jobs** shows up to **120** real Japan-market openings (Apify + ATS + Remotive/Jobicy)
- **Company dedupe**: each company appears at most twice; exact (company + title + location) duplicates are removed
- **Resume upload** and **no-resume** both auto-fetch and land on Jobs → Apply
- Header shows "N jobs · M companies"
- No-resume part-time: real jobs first (Apify + feeds), search links second

- **Relevance filter**: only jobs that match the selected role are shown (e.g. Travel / Tour → tour, travel, inbound, guide, hotel roles; no unrelated tech/enablement jobs)
- Role-specific Japanese keywords sent to Indeed JP / Baitoru (up to 6 per site)
- "Typical range" example card is collapsed below real jobs

- **Display guard**: every screen (Apply, no-resume results) only lists jobs that match the selected role; saved results from older versions are cleared once on update
- App files are revalidated on each load (no more stale cached version)

## Deploy
Hard-refresh for `fj-v22.3.2`.
Set Apify token under Tools for Japanese part-time listings (Baitoru / Indeed JP). Without a token the list is still filled from ATS + Remotive + Jobicy.
