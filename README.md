# FindJob Now PWA V23.0.0 — Enterprise Regeneration

## What changed
Complete rebuild of the user journey per the V23 regeneration brief:

**Resume → Profile → Real Jobs → Apply → Track**

### Landing (clean)
- Upload Resume
- Continue Without Resume
- Load Saved Profile

### Path A — Resume
1. Upload (PDF / DOCX / TXT)
2. Local AI-style analysis (name, email, phone, skills, years, seniority, industry flags…)
3. Auto Master Profile (editable)
4. Application package (resume + profile + default note)
5. One-tap **Find Real Opportunities**

### Resume memory
- SHA-256 of the file
- Same resume → load existing profile, skip re-analysis

### Path B — No resume
- Goal checkmarks (Part-Time, Hourly, Full-Time, Executive, Remote, Any)
- Category checkmarks (Tourism, Travel, Hotel, Hospitality, …)
- Find Real Opportunities

### Jobs
- Priority: ATS (Greenhouse / Lever / Ashby) → Remotive / Jobicy → Apify Japan boards (Indeed JP / Baitoru when token set)
- Match score 0–100 vs profile / goals / categories
- Cards: match %, title, company, location, salary, visa, posted, source, Apply / Save / Open

### Apply assistant
- Resume / Profile / Note readiness
- Copy note, download resume, open apply page, save & track
- **Never auto-submits**

### Tracker
- Columns: Saved · Applied · Interview · Offer · Rejected · Archived
- Drag & drop between columns

### Package system
- Export / Import JSON package (profile, note, tracker, settings, bookmarks…)
- Header 💾 button

### UX
- ✅ / ⬜ checkmark selection (no radios)
- Guided “👉 Next Step” indicators
- Bottom nav: Home · Profile · Jobs · Apply · Tracker
- Tools (salary, visa, culture, JLPT) secondary
- Dark theme, iPhone / Safari, PWA, local-first

## Deploy
Hard-refresh or clear site data for `fj-v23.0.0`.
Optional: set Apify token (Tools / localStorage `fj_apify_token`) for Indeed JP + Baitoru volume.
