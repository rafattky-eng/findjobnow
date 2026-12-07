# FindJob Now V9.6.1

**Release date:** 7 December 2026

## New: Tokyo Public & Institutional section

Added a dedicated tab **🏛️ Tokyo Public / 東京公的機関** under Find jobs with five official channels:

| Source | Official page | How to use |
|--------|---------------|------------|
| **Ministry of Foreign Affairs (MOFA)** | https://www.mofa.go.jp/mofaj/annai/saiyo/index.html | Open page → check open posts (permanent / mid-career / fixed-term) → apply via MOFA process |
| **JETRO** | https://www.jetro.go.jp/recruit/ | Full-time, contract, advisor & specialist openings → apply per each post’s instructions |
| **JICA mid-career** | https://www.jica.go.jp/recruit/shokuin/mid-career/ | Register on JICA my-page → view open posts → apply online when a window is open |
| **Foreign embassies in Tokyo** | https://www.mofa.go.jp/about/emb_cons/protocol/ | Official mission list → open each embassy’s own careers page / LinkedIn → apply there |
| **Tokyo Employment Service Center for Foreigners** | https://jsite.mhlw.go.jp/tokyo-foreigner/ | Free public counselling & placement (Yotsuya / FRESC). English support by appointment |

### Important limitations (honest product behaviour)
- These organisations do **not** expose a public JSON API that a client-side PWA can poll.
- The app therefore opens the **official page**. The user checks current openings and completes the application on that organisation’s site.
- FindJob Now never claims that a post is open or submits an application on the user’s behalf.

### Also in this release
- Builds on V9.6.0 (smarter application notes, dynamic interview questions, GaijinPot-first board order, CSP cleanup).
- Cache version bumped to `fj-v9.6.1`.
