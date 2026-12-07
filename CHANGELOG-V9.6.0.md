# FindJob Now V9.6.0

**Release date:** 7 December 2026

## Focus
Follow the concrete improvement plan from the product review (data path, smarter preparation, technical debt).

## Phase 1 — Data path (realistic for a static PWA)
- GaijinPot and other foreigner-focused boards are now listed **first** in the search shortcuts (GaijinPot, Jobs in Japan, CareerCross, Daijob, WeXpats).
- Expanded Lever and Ashby company boards (Netflix, Shopify, Atlassian, Cursor, Anthropic, Perplexity, …) to increase the chance of Japan-eligible public-feed hits.
- Honest messaging retained: public feeds are limited; the primary path for visa-sponsorship roles remains opening the real Japan job boards.

> Note: GaijinPot has **no public API**. A pure client-side GitHub Pages app cannot legally or reliably scrape it. The recommended path is therefore a prominent, pre-filled board shortcut + stronger preparation tools.

## Phase 2 — Smarter preparation workflow
- **Application note** is now context-aware:
  - Detects JLPT level stated in the job.
  - If the user’s profile indicates a lower / studying level, automatically inserts a sentence such as “I am currently studying for JLPT N2”.
  - Adds visa-sponsorship and English-only lines when the listing signals them.
- **Interview Prep** now shows **3 questions likely asked at [Company]**:
  - Company name is taken from the current job card or the note context.
  - Questions are grounded in typical Japan interview culture (motivation for the company, cultural adaptation, Japanese-language plan).
  - English + Japanese versions are shown side-by-side.

## Phase 3 — Technical debt
- CSP: removed `'unsafe-inline'` from `script-src` (all application logic lives in `app.js`).
- Version bumped across `app.js`, `index.html`, `sw.js`, `manifest.webmanifest`.
- Legacy resume migration function is still present for users who may still have old Base64 data; it remains non-blocking.

## What stayed the same
- Design system, colours, privacy model, no-account rule, local CV storage.
- Honest labelling of public-feed results vs job-board search links.
- Application tracker, backup/restore, PWA install.

## Recommendation for the next major step (backend)
To truly “integrate GaijinPot” with structured `visa_support` / `jlpt_level` / `english_only` fields, a small backend or scheduled worker (Cloudflare Worker + cache) that runs a respectful scraper (or a paid feed) is required. The client can then call a single `/api/jobs` endpoint. That is the cleanest long-term fix for the data engine.
