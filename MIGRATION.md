# Migration V33 → V34

- schemaVersion → 34 via migrateToV34()
- New exclusion flags default ON if missing
- careerInterests / companyPrefs seeded with sensible defaults
- IndexedDB and bilingual profiles unchanged
- localStorage key remains fj24_state

## V34.4.0
Storage schema unchanged. Export a backup (💾) first; do not clear browser data.
