# Desktop and tablet browser parity

Run: `PARITY_EXTRA_WAIT=5000 PARITY_FOCUS=1 PARITY_FOCUS_NAME=settled PARITY_CASES='[{"route":"/thank-you","width":1440},{"route":"/eyewear","width":810}]' node scripts/parity-desktop.mjs`

Static original manifest and localized site were fulfilled through Playwright interception without a server or network fallback. Chromium viewport height was 900 CSS pixels, device scale 1; screenshots compare RGB channel differences above 8. Focused checks repeated home and cases with nonzero pixel differences using the corrected fixture stub. Computed fonts, headings and positions, visible images, landmarks, page metrics, status and runtime errors are recorded in results.json.

| Route | Width | Original/local HTTP | Different pixels | Structural checks |
| --- | ---: | --- | ---: | --- |
| /thank-you | 1440 | 200/200 | 0 | pass |
| /eyewear | 810 | 200/200 | 1245 | pass |

Saved screenshot pairs cover home, eye care, visit and a CMS journal article at both widths. Screenshots cover the viewport only; layout metrics include full document height.

Completed 2 comparisons; 1 had zero pixels above threshold.
