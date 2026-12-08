# FindJob Now V16.0.0

## JFU16 implementation
- Replaced ATS-platform assumptions with explicit Easy Apply evidence detection. ATS provider domains alone do not imply Easy Apply.
- Added freshness scoring with the requested age bands.
- Added listing-quality and source-evidence scoring, with careful labels to avoid implying independent employer vetting.
- Added transparent visa signal states (yes/no/unknown) and application difficulty (Easy/Moderate/Long/Unknown heuristic).
- Changed the interview number to a profile-fit estimate, not a claimed probability.
- Implemented the requested weighted overall rank.
- Deduplicates normalized company + title + location and prefers the newest dated duplicate.
- Added feed-level counts for real listings, explicit Easy Apply signals and visa signals.
- Added This Week and Tokyo filters alongside existing visa, English/no-Japanese, remote and match filters.
- Expanded application funnel analytics with interview, offer and rejection rates.
- Updated app and service-worker version to 16.0.0.

## Deliberate safeguards / not claimed as implemented
- The configured feeds do not provide a reliable all-Japan live vacancy index for LinkedIn, CareerCross, Daijob, GaijinPot and Jobs in Japan. Existing board-search links remain links, not scraped vacancy records.
- A listing URL cannot be reliably validated as active from a static browser app due to CORS, anti-bot and provider restrictions. Employer-page verification remains required.
- Easy Apply is not inferred from Greenhouse, Lever, Ashby or SmartRecruiters branding.
- No objective employer trust rating, verified interview probability, automated watchlist polling, push alerts, background reminders, or automatic application submission is possible with the current static GitHub Pages-only architecture.
- The tracker stores data locally on the device; use the existing backup function before changing devices or clearing browser data.
