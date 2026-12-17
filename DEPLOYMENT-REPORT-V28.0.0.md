# Deployment Report — FindJob Now v28.0.0
Upload all root files to the GitHub Pages repo, hard-refresh, confirm footer v28.0.0 and cache `fj-v28.0.0`. Existing localStorage/IndexedDB data is untouched (same storage key, additive migration).

## Not implemented yet (remaining from JFV28.txt)
- Per-query precise search generation (separate queries per term); search links still come from v27 builders.
- Loading indicator / in-flight lock UI, Save & Search Now rename, Refresh Results button wording.
- Company card "View All Positions" rework, per-job tracker IDs, Needs Verification labels.
- Duplicate HTML ID audit on the Jobs page and event-delegation rewrite.
- Smart Apply: IndexedDB resume verification, personalised note editor, download package, full copy buttons.
- Recruiter section restructure, Japanese ATS list expansion, CSP/URL-validation review.
- Verified Direct Apply needs a secure backend and ATS credentials; not possible on static GitHub Pages.
- Not tested on a real iPhone or against live feeds.
