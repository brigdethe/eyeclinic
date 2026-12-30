# Desktop and tablet browser parity

Run: `node scripts/parity-desktop.mjs`

Static original manifest and localized site were fulfilled through Playwright interception without a server or network fallback. Chromium viewport height was 900 CSS pixels, device scale 1; screenshots compare RGB channel differences above 8. Every direct route was visited at 1440 and 810 pixels wide. Computed fonts, headings and positions, visible images, landmarks, page metrics, status and runtime errors are recorded in results.json.

| Route | Width | Original/local HTTP | Different pixels | Structural checks |
| --- | ---: | --- | ---: | --- |
| / | 1440 | 200/200 | 0 | pass |
| /404 | 1440 | 404/404 | 0 | pass |
| /accessibility | 1440 | 200/200 | 0 | pass |
| /eye-care | 1440 | 200/200 | 683 | pass |
| /eye-care/childrens-eye-care | 1440 | 200/200 | 0 | pass |
| /eye-care/contact-lenses | 1440 | 200/200 | 0 | pass |
| /eye-care/dry-eye-assessments | 1440 | 200/200 | 0 | pass |
| /eye-care/eye-exams | 1440 | 200/200 | 107 | pass |
| /eye-care/myopia-consultations | 1440 | 200/200 | 127 | pass |
| /eyewear | 1440 | 200/200 | 0 | pass |
| /fees | 1440 | 200/200 | 0 | pass |
| /journal | 1440 | 200/200 | 5314 | pass |
| /journal/choosing-frames-beyond-the-mirror | 1440 | 200/200 | 0 | pass |
| /journal/questions-to-ask-at-a-myopia-consultation | 1440 | 200/200 | 0 | pass |
| /journal/what-to-bring-to-your-eye-exam | 1440 | 200/200 | 0 | pass |
| /practice | 1440 | 200/200 | 0 | pass |
| /privacy | 1440 | 200/200 | 0 | pass |
| /terms | 1440 | 200/200 | 0 | pass |
| /thank-you | 1440 | 200/200 | 4631 | pass |
| /visit | 1440 | 200/200 | 0 | pass |
| / | 810 | 200/200 | 0 | pass |
| /404 | 810 | 404/404 | 0 | pass |
| /accessibility | 810 | 200/200 | 0 | pass |
| /eye-care | 810 | 200/200 | 0 | pass |
| /eye-care/childrens-eye-care | 810 | 200/200 | 0 | pass |
| /eye-care/contact-lenses | 810 | 200/200 | 0 | pass |
| /eye-care/dry-eye-assessments | 810 | 200/200 | 0 | pass |
| /eye-care/eye-exams | 810 | 200/200 | 0 | pass |
| /eye-care/myopia-consultations | 810 | 200/200 | 0 | pass |
| /eyewear | 810 | 200/200 | 2054 | pass |
| /fees | 810 | 200/200 | 0 | pass |
| /journal | 810 | 200/200 | 0 | pass |
| /journal/choosing-frames-beyond-the-mirror | 810 | 200/200 | 0 | pass |
| /journal/questions-to-ask-at-a-myopia-consultation | 810 | 200/200 | 378 | pass |
| /journal/what-to-bring-to-your-eye-exam | 810 | 200/200 | 5048 | pass |
| /practice | 810 | 200/200 | 0 | pass |
| /privacy | 810 | 200/200 | 5277 | pass |
| /terms | 810 | 200/200 | 0 | pass |
| /thank-you | 810 | 200/200 | 5047 | pass |
| /visit | 810 | 200/200 | 1870 | pass |

Saved screenshot pairs cover home, eye care, visit and a CMS journal article at both widths. Screenshots cover the viewport only; layout metrics include full document height.

Completed 40 comparisons; 29 had zero pixels above threshold.

## Findings and limits

All 40 cases match HTTP status, title, H1, document size, computed heading geometry/style, sampled font styles, font-face statuses, visible image geometry/decoded size, header/footer and landmark geometry.

All local working cases report zero page errors. The first matrix used an original-only analytics stub that caused Unexpected token export. Fresh corrected-fixture home smoke and focused repeat show zero original and local page errors.

29 of 40 initial viewport comparisons have no RGB channel differences above 8. Eleven nonzero comparisons remain listed without asserting perfect pixel equality.

Focused repeats demonstrate changing differences with identical computed geometry. Eye-care and journal became zero; eye-exams/myopia differences are confined to Framer badge. Thank-you and eyewear focused differences extend outside badge (text raster/compositor timing suspected, not proven). No site CSS/layout discrepancy was identified.

The Manrope font used by page content loaded successfully in both surfaces (weights 400, 500, 600, 700 on home); the unused placeholder face has the same error status in each. Images visible in the viewport decoded successfully. /404 returned HTTP 404 in each surface.

### Initial nonzero viewport comparisons

| Route | Width | Pixels above threshold | Ratio | Bounds x1,y1,x2,y2 |
| --- | ---: | ---: | ---: | --- |
| /eye-care | 1440 | 683 | 0.0527% | 1282, 843, 1414, 879 |
| /eye-care/eye-exams | 1440 | 107 | 0.0083% | not retained |
| /eye-care/myopia-consultations | 1440 | 127 | 0.0098% | not retained |
| /journal | 1440 | 5314 | 0.4100% | not retained |
| /thank-you | 1440 | 4631 | 0.3573% | not retained |
| /eyewear | 810 | 2054 | 0.2818% | not retained |
| /journal/questions-to-ask-at-a-myopia-consultation | 810 | 378 | 0.0519% | not retained |
| /journal/what-to-bring-to-your-eye-exam | 810 | 5048 | 0.6925% | not retained |
| /privacy | 810 | 5277 | 0.7239% | not retained |
| /thank-you | 810 | 5047 | 0.6923% | not retained |
| /visit | 810 | 1870 | 0.2565% | 650, 842, 789, 886 |

### Fresh process with corrected fixture

The original-only syntax error was introduced by the old local interception stub, not the archived site. See corrected-fixture-smoke.json and focused/results.json. Seven focused comparisons report zero page errors in both surfaces and identical structural metrics.

| Route | Width | Pixels above threshold | Ratio | Bounds x1,y1,x2,y2 |
| --- | ---: | ---: | ---: | --- |
| / | 1440 | 0 | 0.0000% | none |
| /eye-care | 1440 | 0 | 0.0000% | none |
| /eye-care/eye-exams | 1440 | 5277 | 0.4072% | 1280, 842, 1419, 880 |
| /eye-care/myopia-consultations | 1440 | 2859 | 0.2206% | 1280, 844, 1419, 880 |
| /journal | 1440 | 0 | 0.0000% | none |
| /thank-you | 1440 | 19771 | 1.5255% | 107, 763, 1417, 899 |
| /eyewear | 810 | 6349 | 0.8709% | 26, 25, 788, 880 |

The maximum initial difference was 0.7239% (/privacy at 810). The maximum focused difference was 1.5255% (/thank-you at 1440). No claim of universal pixel equality is made. All screenshots are viewport captures, and full document geometry is separately recorded.
