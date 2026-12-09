# V17.0.0 static validation report

- Package generated from V16.0.0 baseline + Smart Apply foundation changes.
- JavaScript syntax validation: `node --check app.js` passed.
- New surfaces to verify manually in browser:
  - Tools → Profile & Note: edit fields, save, reload page, confirm persistence.
  - Profile completion % updates after save.
  - Jobs → Smart Apply Kit card shows readiness score.
  - Apply Wizard sheet shows Apply Readiness banner.
  - Application note generation still works with and without master note.
  - Tracker, resume upload/download, live feeds, EN/JP language switch unchanged.
- Safari / iOS PWA: after deploy, force-refresh or reinstall to pick up new service worker (`fj-v17.0.0`).
- No automated application submission paths were added.
- Public job source availability remains external; check status in-app after deployment.
