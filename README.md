# Morrow Optometry local frontend

`site/` is generated directly from the verified frozen published frontend. The original Framer markup, CSS, components, badge, fonts, imagery, responsive variants and animation code are retained. No backend or submissions are implemented.

Run `node scripts/test_local.mjs` after building for socket-free adapter and request-guard tests. Run `npm run build` to regenerate `site/` offline, and `npm run verify` for static checks. Python 3 and Node are required; no package installation is needed. For a later local preview only, `npm run serve -- --port 8000` serves `site/` on localhost. No server was started during this work. Route paths work without trailing-slash redirects and unknown routes return the original 404 page.

Edit `edits.json` for small plain-text changes. Example: `{"text":[{"from":"See well. Feel like yourself.","to":"See clearly. Feel like yourself."}]}`. Build updates matching HTML and emitted module literals together. It refuses replacements that match only one side, preventing common hydration reversions. Use unique phrases, plain text without code/HTML delimiters, then run verification. This is literal source transformation, not recovery of authored Framer components.

Edit `styles.local.css` for local style overrides, loaded after original styles on every route. Use selectors and CSS token names from generated HTML/module styles. These overrides persist through hydration. For structural changes, change the deterministic builders under `scripts/`, keeping HTML and its emitted component module synchronized; direct changes inside `site/` are overwritten on rebuild.

CMS article/service/gallery text is embedded in both SSR HTML and binary browser data. The general text tool intentionally refuses phrases found in the raw CMS binaries, as well as HTML-only edits. Changing these records requires synchronized SSR plus a compatible client data transformation; do not change binary byte lengths or offsets manually. The original CMS binaries are preserved, with only browser byte-range loading adapted. There is no server-side CMS. Module/CMS patch details are recorded in `stage3-runtime-report.json`.

`localization-map.json` maps every original URL to a working file. `frozen-reference/` stays untouched and read-only. The two builders split HTML/assets from emitted JavaScript. All live resource paths are local; external attribution/NHS navigation remains external. CSP and the early local request guard block remote resource/service calls and submissions. The demo appointment controls retain their original inert behavior.

This baseline is ready for independent parity testing, not certified pixel/interaction parity. No browser/server was run here, no audio/video was retrieved, and no commit, push or deployment occurred. `eyeclinic` was not accessed.

## Stage 4 browser results and stage 5 TypeScript

The small local Chromium install enabled pipe-only testing with intercepted virtual origins. All 20 routes were compared at 390/810/1440px; structural checks matched. Mobile screenshots were exact; desktop captures showed documented timing variance. See `STAGE4_REPORT.md` for measured scope and caveats. No server or external site requests were used.

The separate `authoring/` React + TypeScript adapter now builds with Vite without rebundling the baseline or adding another React runtime. Run `npm run typecheck`, `npm run build:authoring`, and `npm run verify:authoring`. Optional `npm run build:integrated` creates `site-authoring/`, leaving `site/` unchanged. See [authoring instructions](authoring/README.md) for typed routes, components, content, and default-null TSX integration.


## Kountry Eyecare text variant

The Kountry copy is maintained in kountry-copy.json and applied with npm run build:kountry. The full npm run build also generates site-kountry/. The optional npm run serve targets site-kountry/; it has not been started. Original site/ and frozen-reference/ remain the fidelity baseline, and authoring/ remains the React/TypeScript extension scaffold. Site markup, route destinations, external link targets, CSS, imagery, fonts, and binary CMS sources are retained. Decoded CMS text is mapped client-side so the new copy survives navigation. Prices, clinic hours, appointment duration, and official legal terms require clinic confirmation before launch. Original template URL slugs and stock imagery were intentionally retained for text-only scope.
Browser verification: npm run verify:kountry renders each page with intercepted requests and no listener. All 20 routes rendered with no page errors, image errors, horizontal overflow, or original-clinic text identified by the final scan. The service navigation test reached the new Glaucoma assessments heading.
