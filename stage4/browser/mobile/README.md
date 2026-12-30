# Mobile browser parity

Run `node scripts/parity-mobile.mjs` from the repository root. Chromium uses Playwright pipe with intercepted frozen/local files and no server.

All 20 routes at 390×900 have matching status, body text, document geometry, visible image loading, font readiness and resolved links. Every initial viewport comparison has 0 differing pixels (351,000 pixels each). The `/404` route returns 404 on both surfaces.

| Route | Original/local status | Pixel difference |
|---|---|---|
| / | 200/200 | 0 |
| /404 | 404/404 | 0 |
| /accessibility | 200/200 | 0 |
| /eye-care | 200/200 | 0 |
| /eye-care/childrens-eye-care | 200/200 | 0 |
| /eye-care/contact-lenses | 200/200 | 0 |
| /eye-care/dry-eye-assessments | 200/200 | 0 |
| /eye-care/eye-exams | 200/200 | 0 |
| /eye-care/myopia-consultations | 200/200 | 0 |
| /eyewear | 200/200 | 0 |
| /fees | 200/200 | 0 |
| /journal | 200/200 | 0 |
| /journal/choosing-frames-beyond-the-mirror | 200/200 | 0 |
| /journal/questions-to-ask-at-a-myopia-consultation | 200/200 | 0 |
| /journal/what-to-bring-to-your-eye-exam | 200/200 | 0 |
| /practice | 200/200 | 0 |
| /privacy | 200/200 | 0 |
| /terms | 200/200 | 0 |
| /thank-you | 200/200 | 0 |
| /visit | 200/200 | 0 |

Both surfaces produced the same observed interaction behavior:

- Phone menu opens/closes; header navigates to eyewear and footer to privacy. Open menus are pixel exact.
- Eye-care card and published journal service action navigate to eye exams while preserving a window marker, confirming client navigation. Journal article links are absent in both published indexes; article detail URLs were tested directly.
- FAQ changes Closed → Open → Closed, with height 169 → 242.59375 → 169px.
- Carousel next/previous changes scrollLeft 0 → 316 → 0.
- Name/email fields and both selects accept edits (Eye exams, Monday). Send request is an inert anchor with no href; no submission was attempted.
- With reduced motion disabled, appear animation settles at opacity 1 and transform none.
- 809px home and open menu are pixel exact (728,100 pixels each).

Fresh interaction and tablet passes have zero page errors on both surfaces. The first route matrix records an original-only `Unexpected token export` from the earlier analytics stub; the fixture was corrected before the fresh passes. It is a harness artifact, not a candidate app discrepancy.

Measured details, controls, errors and request blocks are in `results.json`; selected paired screenshots accompany it. Initial viewport comparisons do not cover every scroll position.
