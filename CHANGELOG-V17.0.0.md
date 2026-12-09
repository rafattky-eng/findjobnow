# FindJob Now V17.0.0

## Smart Apply foundations (from JFU16-17-18 plan)

### Implemented (client-side, local-only)

- **Master Application Profile**  
  Editable fields: Name, Email, Phone, Current Location, Nationality, Visa Status, LinkedIn, Portfolio/Website, Preferred Locations, Preferred Roles.  
  Stored in localStorage under `masterProfile`.  
  Profile Completion Score (0–100%) shown in Tools and Apply Kit.

- **Default Application Note / Master Cover Letter**  
  User can write a reusable base note once.  
  Job-specific notes still generated; master note is used when helpful.

- **Apply Readiness Score**  
  Weighted from: resume present, name, contact, note, profile completion, job match.  
  Displayed in Smart Apply Kit card and Apply Wizard sheet with “Ready / Almost ready / Missing information” labels.

- **Enhanced Apply Kit**  
  Renamed to Smart Apply Kit. Shows readiness + quick link to edit profile.  
  Apply Wizard continues to prepare CV download + note copy only; **never auto-submits**.

- **Tools entry point**  
  New “Profile & Note” tool + prominent completion card on Toolkit screen.

- **Migration**  
  Existing installs receive empty masterProfile / masterNote; name and visa are seeded from prior profile/onboarding when available.

### Deliberate scope / not claimed

- **Resume Vault (multiple named resumes)** — structure prepared in plan; current release still uses the single primary resume in IndexedDB. Multi-resume UI planned for a follow-up.
- **Direct ATS Apply (Greenhouse / Lever / Ashby APIs, auto form fill, browser extension)** — requires permissions, remote backends or an extension, and is outside the static GitHub Pages architecture. Remains roadmap (V17+ / V18 in the master plan).
- **Automatic form population or one-click submit on third-party sites** — intentionally **not** implemented. User always reviews and submits on the employer site.
- No server-side storage of personal data. Everything stays on the device (localStorage + IndexedDB).

### Global rules respected

- Never submit applications without final user confirmation.  
- Never store sensitive information outside user-controlled storage.  
- Always generate / allow company-specific notes.  
- Always track applications the user marks.  
- Prefer Direct / Easy Apply signals where the feed provides evidence (from V16).

### Version bump

- `APP_VERSION` → 17.0.0  
- Service worker cache → `fj-v17.0.0`  
- Manifest version → 17.0.0  
- index.html footer → v17.0.0
