# FindJob Now PWA V22.3.0

## Highlights
- **Find Jobs** shows up to **120** real Japan-market openings (Apify + ATS + Remotive/Jobicy)
- **Company dedupe**: each company appears at most twice; exact (company + title + location) duplicates are removed
- **Resume upload** and **no-resume** both auto-fetch and land on Jobs → Apply
- Header shows "N jobs · M companies"
- No-resume part-time: real jobs first (Apify + feeds), search links second

## Deploy
Hard-refresh for `fj-v22.3.0`.
Set Apify token under Tools for Japanese part-time listings (Baitoru / Indeed JP). Without a token the list is still filled from ATS + Remotive + Jobicy.
