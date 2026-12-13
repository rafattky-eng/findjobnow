# FindJob Now PWA V22.1.0

Japan-focused, on-device, no-account job PWA.

## V22.1.0
- Real Japanese part-time jobs first (Apify: Baitoru + Indeed JP)
- ROLE_TO_JP / roleToJapanese() for all JP board searches
- Tools → Apify settings (token in localStorage `fj_apify_token` only)
- Result order for part-time: 今すぐ応募できる求人 → feeds → もっと探す → typical card

## Deploy
Upload all files to GitHub Pages root. Hard-refresh for `fj-v22.1.0` service worker cache.
Set Apify token under Tools → Apify settings to enable live Baitoru/Indeed listings.
