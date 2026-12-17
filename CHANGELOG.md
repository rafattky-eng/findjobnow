# FindJob Now V26.1.0 — Practical guidance on top of V26 matching

Builds on V26.0.0 matching repair. Turns known limitations into in-app guidance.

## Recommendations implemented
1. **Assisted Easy Apply first** — UI states clearly that public GitHub Pages cannot do authorized one-click API submit; Mode B (prepare package → open employer site) is the supported path.
2. **Empty / few results are success** — No filler jobs. Guidance panel explains filters are working and offers:
   - Widen to Low+Medium
   - Japan Deep Search
   - Open Job Websites
   - Edit Preferences
   - Search again
3. **Apify token safety** — Optional token field on Preferences; stored only in localStorage on this device; warning never to put production secrets in GitHub.
4. **Privacy honesty** — Apply screen notes that data stays on device until the user opens an external site or copies fields.

## Matching (unchanged from 26.0 intent)
- Two-stage filter + rank, job levels Low/Medium/High, no executive force from resume alone, multi-role per company.

## Version
- App **26.1.0** · SW `fj-v26.1.0`
