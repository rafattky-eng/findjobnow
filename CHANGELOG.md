# FindJob Now v30.0.0-phase2

## v30.0.0-phase2 (Japanese job data architecture)
- Japan-first filter: domestic categories / easy mode deprioritize pure foreign remote listings.
- `japanLocationScore` ranks Tokyo/on-site Japan above vague worldwide remote.
- Expanded external-search keywords for V30 categories (restaurant hall/kitchen, hotel housekeeping, retail, warehouse, etc.).
- Tokyo ward locations (Nerima, Nakano, Itabashi, Toshima, Saitama) in JP search context.
- `normalizeJob`: verificationStatus, rejects homepage-only URLs as vacancies.
- Source health: explicit `JapanDomestic: no_public_api` and clearer external-only messaging.
- Still no scraped Hello Work / Indeed JP / Townwork (CORS/ToS) — External Search panel remains the path for those boards.
- No fabricated job cards.

## v30.0.0-phase1
- Guided 8-step search; Find Easy Jobs / Search by Experience.
