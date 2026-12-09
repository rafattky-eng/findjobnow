# JFU16-17-18 implementation audit — FindJob Now V17.0.2

This audit compares the supplied `JFU16-17-18.txt` with the supplied V17.0.1 source package. “Implemented” means the current source contains the feature; it does not mean every third-party site has been live-tested.

## V16 — Smart Apply foundations

| Requirement | Status | Finding |
|---|---|---|
| Master application profile | Partial | Editable profile exists. It is persisted in the app state via localStorage, not IndexedDB as specified. |
| Resume Vault with multiple named resumes | Not implemented | The app still uses one primary resume. |
| Default application note | Implemented | Reusable master note is present and stored locally. |
| Job-specific note generator | Partial | Existing local note-generation/preparation logic exists; it is not a hosted AI service and quality depends on the job text available. |
| Full Apply Kit (resume, note, cover letter, interview sheet, follow-up email) | Partial | Application preparation and email/note tools exist; not every requested artifact is generated and bundled automatically. |
| Quick Apply Assistant / auto-fill | Not implemented | The PWA prepares content and opens destinations; it cannot populate fields on other domains. |
| Application tracker | Partial | Local application tracking exists, but the full requested history schema and automatic stage integration are not complete. |

## V17 — Direct ATS Apply Engine

| Requirement | Status | Finding |
|---|---|---|
| Detect Greenhouse, Lever, Ashby, SmartRecruiters, Workable, Jobvite | Partial | Feed integration covers Greenhouse, Lever, Ashby and SmartRecruiters. Workable and Jobvite are not integrated. |
| Direct Apply eligibility checks | Not implemented | No ATS-specific capability/permission validation is implemented. |
| Direct ATS API submission | Not implemented | No application-submission API calls are present. |
| Application completeness validation | Partial | Readiness scoring exists, but there is no ATS form-level required-field validation. |
| Apply readiness score | Partial | A local heuristic score exists; it is not a guarantee of ATS acceptance. |
| Automatic resume selection | Not implemented | Only one primary resume is supported. |
| Automatic cover-letter selection by job family | Partial | Notes can be prepared, but there is no multi-template selection engine across the listed job families. |
| Full application history and duplicate prevention | Partial | A local tracker exists; the complete requested record model and duplicate protection are not fully implemented. |

## V18 — Browser extension ecosystem

| Requirement | Status | Finding |
|---|---|---|
| Chrome / Edge / Safari extension | Not implemented | No extension package or extension manifest is included. |
| Third-party form detection | Not implemented | A GitHub Pages PWA cannot inspect other sites' forms. |
| Automatic field population | Not implemented | Requires a browser extension or approved partner integration. |
| Automatic resume upload | Not implemented | Requires browser extension permissions and user interaction on the target site. |
| Application-note insertion | Not implemented | Requires browser extension permissions and target-site integration. |
| One-click review-and-submit flow | Not implemented | No extension assistant panel exists. |
| Success optimizer / follow-up automation / interview prep | Partial | Some local tracking and interview tools exist; automatic analytics, scheduled follow-up and full company research are not implemented. |

## Corrective changes in V17.0.2

- Missing location data is no longer silently changed to “Japan”.
- SmartRecruiters results must pass explicit Japan-location filtering.
- Source requests are concurrency-limited to reduce request bursts and improve mobile reliability.
- Job cards distinguish direct ATS-hosted application destinations from third-party aggregator links.
- The app explicitly warns that feed results are not proof a vacancy is still open.
- App, manifest, service worker and visible version are synchronized to 17.0.2.

## Architectural recommendation

Keep the current GitHub Pages PWA as the job discovery, profile, resume and application-tracking dashboard. Treat V17 direct ATS API integrations and V18 form automation as separate projects. The safe next step for form filling is a separately packaged Chrome/Edge extension with explicit per-site permissions, user-triggered field fill, a review screen, and no automatic final submission. Safari support needs its own packaging and testing path.

Do not label any job “Easy Apply” merely because it uses Greenhouse, Lever, Ashby or SmartRecruiters. The current release only shows an Easy Apply signal when explicit listing evidence is found.
