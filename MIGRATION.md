# Migration to V33.0.0

## From V32 / V31
- `schemaVersion` advances to 33 via `migrateToV33()`
- Existing `resumeEn` / `resumeJp` / `profileEn` / `profileJp` / tracker / bookmarks retained
- IndexedDB name unchanged (`findjobnow-v31-files`) so stored resume blobs remain available
- New settings defaults: exclude sales ON, exclude coding ON, theme = system, all job levels selected
- localStorage key remains `fj24_state` (no wipe)

## Notes
- Start over still clears resumes and profile by user action only
- Service worker cache name changes to `fj-v33.0.0` (old caches deleted on activate)
