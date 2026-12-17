# Test Report — v28.2.0 (what was actually run)
| Check | Result |
|---|---|
| `node --check app.js` | Pass |
| classifyJobLevel, 10 title cases incl. ambiguous ones (extracted and run in Node; descriptions containing "director" ignored) | 10/10 pass |
| Tests 1–12 from JFV28.txt (end-to-end, browser, iPhone Safari, live feeds, backup round-trip) | NOT RUN: no browser or network in this environment |

Header/layout fix in 28.2.0: code-checked only, not visually tested on a device.
