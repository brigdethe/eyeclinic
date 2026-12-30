# Stage 4 — measured browser parity

The earlier browser-unavailable report is superseded. A free Chromium headless shell (131.6 MiB download) and twelve missing shared-library packages (under 1 MiB compressed) were installed/extracted into the project cache only. Playwright launched with `--remote-debugging-pipe`. All page requests were intercepted and fulfilled from snapshot/local bytes; no local server or TCP debugging port was used. Analytics/editor resources were stubbed, unknown resources and writes blocked. No audio/video was retrieved.

Two independent GPT-6.1 Sol medium agents measured:

- Mobile: all 20 routes at 390px, including HTTP 404, matched text, geometry, loaded fonts, visible images and resolved navigation targets, with zero differing viewport pixels. Home/menu checks at 809px were also pixel-identical.
- Desktop/tablet: all 20 routes at 1440px and 810px matched status, document text, headings, loaded fonts, visible images and header/footer geometry: 40/40 structural cases. In initial viewport captures, 29/40 were pixel-identical; 11 showed differences, up to 0.724% of pixels at the configured threshold. Focused repeats varied, including a 1.526% difference. A final longer-settle `/thank-you` capture returned zero differing pixels. These are documented rendering/animation timing variances; **not a claim of universal pixel identity**. No visual-source change was justified.
- Both sides: menu open/close, header/footer links, FAQ expansion/collapse, carousel movement, service CMS client navigation with a preserved window marker, and form name/email/select edits matched. No submission was attempted. The original journal cards link to services, not journal articles; all article pages were direct-navigation tested, not claimed as published article-link flows.
- Non-reduced-motion appear state was observed settling to opacity 1 / transform none. Main captures used reduced motion, settled fonts/images, fixed clock/locale and finished browser animations. Some JS-driven/compositor timing remained variable.

The first matrix process used an invalid classic-script analytics stub, producing an original-only fixture SyntaxError. The stub was corrected; fresh original/candidate smoke and interaction runs had zero page errors. That artifact was not treated as an application discrepancy. Structural results and screenshot observations are preserved rather than silently replaced.

Evidence and reusable commands: `stage4/browser/mobile/README.md`, `stage4/browser/mobile/results.json`, and `stage4/browser/desktop/results.json` (plus focused/settled subfolders). Run `npm run parity:mobile` or `npm run parity:desktop` only when further browser testing is desired. They use the cached browser, no server. These checks measure selected viewports, not exhaustive full-page or cross-browser equivalence. Loaded/unused placeholder font states are recorded in raw evidence.

On the user's quota instruction, further screenshot reruns stopped. No site/frozen/Eyeclinic edits, commit, push or deployment occurred during parity verification. Stage 5 authoring additions are documented separately and have not been browser-tested.
