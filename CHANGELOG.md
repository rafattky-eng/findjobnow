# FindJob Now v28.3.0

## v28.3.0
- Jobs page: compact sticky filter bar (Re-search / Edit / Clear) with solid background and correct top offset under header + workflow steps so it no longer overlaps job cards or Sources text.
- Sources health moved below the sticky bar (scrolls with content).
- Measured `--wf-h` (workflow steps height) so sticky positioning stays accurate on iPhone.

## v28.2.0
- Compact one-row header; sticky bars now sit under the measured header height (fixes the bar covering Upload Resume on iPhone). Duplicated top safe-area padding removed.

## v28.1.0
- Jobs page: readable source names, "Work: Remote" label (no duplicate "Remote"), raw-count note, wrapped button labels.

## v28.0.0

## Done
- Job level is classified from the job TITLE only (description keywords no longer decide it). "Assistant General Manager", "Sales Executive", "Customer Support Manager" now classify as Medium. Unknown stays Unclassified.
- Low/Medium searches exclude titles classified High (previously a regex also matched "Assistant General Manager").
- Category filter is always enforced (v27 skipped it when the description was short, which let unrelated jobs through).
- Location: ATS/remote jobs with no location are no longer assumed to be Japan; foreign locations are excluded; Remote kept only if the source says Japan/APAC/worldwide.
- Removed the unsupported HTML-scraping of GaijinPot/CareerCross/Daijob/JobsInJapan (CORS-blocked); CSP hosts removed. Those sites remain available as External Search links.
- Stale-search guard: an older, slower search can no longer overwrite newer results; filter signature is saved only when results are applied.
- Backup/import now include jobLevels; API tokens are excluded from backups and ignored on import.
- Tracker shows the Awaiting Confirmation column.
- Version, footer, script cache (?v=28.2.0), SW cache (fj-v28.2.0), manifest updated.

## Not done in this pass (see DEPLOYMENT-REPORT-V28.0.0.md)
