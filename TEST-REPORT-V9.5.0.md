# FindJob Now V9.5.0 — Test Report
Headless Chromium, mocked Greenhouse response (Tokyo non-matching job + Tokyo matching job + Berlin job), role "Travel Consultant".
- Result: matching job first, non-matching Tokyo job kept under "More jobs in Japan"; Berlin job excluded. Diagnostics line shown.
- Part-time selected with no stated part-time jobs: hint + "Show all work types" works.
- No page errors; syntax OK.
Not tested: live APIs (board tokens/CORS), iPhone Safari.
