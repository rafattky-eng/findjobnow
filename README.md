# FindJob Now PWA V22.2.0

Japan-job-first, on-device, no-account PWA.

## V22.2.0 — Japanese-job-first
- **JP_JOB_MAP**: multi-keyword Japanese hiring terms per industry × work type (e.g. Restaurant + Part-time → ホールスタッフ アルバイト, カフェスタッフ アルバイト, バリスタ アルバイト…)
- Location appended automatically (東京 / 大阪 / 新宿…)
- **Tiered boards**: ① Indeed JP · バイトル · タウンワーク · マイナビバイト · 求人ボックス → ② Yolo · GaijinPot · Jobs in Japan → ③ LinkedIn · CareerCross · Daijob
- Keyword bar + **Copy** button on results and Boards tab
- Real Apify jobs first; boost listings with 急募 / 未経験歓迎 / 即日勤務 etc.
- Resume mode & no-resume mode both convert selections → Japanese keywords → search

## Deploy
Upload all files to GitHub Pages root. Hard-refresh for service worker `fj-v22.2.0`.
Optional: Tools → Apify settings for live Baitoru/Indeed dataset items.
