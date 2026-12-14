# V23.0.0 — Enterprise Regeneration

Complete rebuild of the product journey (not a patch).

## Primary objective
Transform from “Resume Analysis + Job Search” into:

**Resume → Profile → Real Jobs → Apply → Track**

## Landing
- Only three actions: Upload Resume · Continue Without Resume · Load Saved Profile
- No wizard noise on first screen

## Resume path
- Upload PDF / DOCX / TXT
- SHA-256 resume memory (same file reloads prior profile)
- Local extraction: name, email, phone, location, languages, skills, years, seniority, industry flags (travel / tourism / hospitality / tech), LinkedIn, etc.
- Auto Master Profile (fully editable)
- Default Application Note (Rafat Kotaki template, permanent, editable, reused)
- Application package stored together
- Prominent **Find Real Opportunities** CTA

## No-resume path
- Goal checkmarks: Part-Time, Hourly, Full-Time, Executive, Remote, Any
- Category checkmarks: Tourism, Travel, Hotel, Hospitality, Retail, Restaurant, Customer Service, Warehouse, Delivery, Office, Remote Work
- Straight to job search

## Job engine (preserved & adapted)
- ATS first: Greenhouse, Lever, Ashby (Japan + travel-relevant boards)
- Remote feeds: Remotive, Jobicy
- Apify: Indeed JP / Baitoru when token present
- Dedupe + max 2 roles per company
- Match score 0–100 against profile, goals, categories
- Up to 120 results

## Job cards
Match % · Title · Company · Location · Salary · Visa · Posted · Source · Apply / Save / Open · Resume/Profile/Note ready indicators

## Application assistant
Checklist · Copy note · Download resume · Open apply page · Save & track  
Never auto-submit

## Tracker
Saved · Applied · Interview · Offer · Rejected · Archived  
Drag-and-drop status updates

## Package system
Export / Import: profile.json equivalent + note + settings + tracker + history + bookmarks

## UX system
- ✅ / ⬜ checkmark selection only
- Guided next-step rail on every flow screen
- Bottom nav: 🏠 Home · 👤 Profile · 💼 Jobs · 📨 Apply · 📊 Tracker
- Secondary tools moved out of main path
- iOS-like transitions, pulse CTAs, dark theme, portrait / one-handed

## Platform
Mobile-first PWA · iPhone / Safari · Offline shell · Local-first storage · Low memory footprint

---

Previous: V22.3.2 (relevance guard, Apify + ATS pool, company dedupe).
