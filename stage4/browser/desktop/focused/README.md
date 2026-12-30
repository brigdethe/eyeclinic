# Desktop and tablet browser parity

Run: `PARITY_FOCUS=1 node scripts/parity-desktop.mjs`

Static original manifest and localized site were fulfilled through Playwright interception without a server or network fallback. Chromium viewport height was 900 CSS pixels, device scale 1; screenshots compare RGB channel differences above 8. Focused checks repeated home and cases with nonzero pixel differences using the corrected fixture stub. Computed fonts, headings and positions, visible images, landmarks, page metrics, status and runtime errors are recorded in results.json.

| Route | Width | Original/local HTTP | Different pixels | Structural checks |
| --- | ---: | --- | ---: | --- |
| / | 1440 | 200/200 | 0 | pass |
| /eye-care | 1440 | 200/200 | 0 | pass |
| /eye-care/eye-exams | 1440 | 200/200 | 5277 | pass |
| /eye-care/myopia-consultations | 1440 | 200/200 | 2859 | pass |
| /journal | 1440 | 200/200 | 0 | pass |
| /thank-you | 1440 | 200/200 | 19771 | pass |
| /eyewear | 810 | 200/200 | 6349 | pass |

Saved screenshot pairs cover home, eye care, visit and a CMS journal article at both widths. Screenshots cover the viewport only; layout metrics include full document height.

Completed 7 comparisons; 3 had zero pixels above threshold.
