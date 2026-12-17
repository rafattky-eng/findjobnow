# FindJob Now V26.0.0
- Removed unconditional executive-target title injection; resume seniority no longer determines recommended job titles.
- Changed keyword generation to avoid unconditional travel/tourism/OTA keyword additions and executive keywords unless executive preference is explicitly selected.
- Corrected deduplication to preserve distinct vacancies per employer, deduplicating by stable job identifier/URL or company-title-location composite.
- Versioned app shell and service-worker cache to V26.0.0.
- JavaScript syntax check passed (Node.js --check).

## Important limitations
This is a targeted code-level repair, not full acceptance testing. The V26 brief requests a multi-select job-level UI, strict mandatory filters, Smart Easy Apply/direct authorized submission, recruiter recommendations, comprehensive source validation and iPhone QA. These were not fully implemented or end-to-end tested in this package. No provider integration is claimed as authorized or live; frontend GitHub Pages cannot safely hold submission credentials.
