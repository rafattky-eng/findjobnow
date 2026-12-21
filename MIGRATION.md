# Migration to V31

## Automatic
On load, if `schemaVersion < 31`:
- Existing `profile` → `profileEn`
- Existing `resumeHash` / name → `resumeEn` metadata
- Legacy IndexedDB key `resume` remains readable as English

Japanese profile starts empty until a Japanese resume is uploaded.

## Manual
Use Backup / Import to export a full package before upgrading when possible.
