# Morrow Optometry — stage 1 migration audit

Audited 2026-12-29 UTC. Source: https://morrowoptometry.framer.website/. Three independent Codex auditors used GPT-6.1 Sol. This repository was empty. Only audit documents, collection scripts and public evidence have been added here; no migration has been implemented. `/workspaces/eyeclinic` was not accessed. No server, TCP listener, port forwarding, deployment, push, paid exporter, form submission or private API was used. Downloaded JavaScript was inspected as text, not executed.

## Recommendation

Use a **direct extraction of the published output**, followed by explicit URL and compatibility transformations. Retain the actual SSR markup, ordered stylesheet rules, React/Framer/Motion modules, route identifiers, responsive variants and original published media. Do not reconstruct components from screenshots or replace the site with a new UI framework.

This can produce editable local *emitted code*. It cannot recover the original Framer canvas, authored JSX, editor history or private CMS. Runtime equivalence is not yet proven: no browser is installed in this project environment, and stage 1 performed static inspection only. The principal demonstrated portability issue is the CMS byte-range protocol described below.

## Measured public surface

| Area | Observed result |
| --- | --- |
| Sitemap | 20 routes: 19 HTTP 200; `/404` HTTP 404. No redirects on these GETs. Unknown-path probe also returns 404. |
| Fixed routes | `/`, `/eye-care`, `/eyewear`, `/practice`, `/fees`, `/visit`, `/journal`, `/privacy`, `/accessibility`, `/terms`, `/thank-you`, `/404` |
| CMS detail routes | 5 `/eye-care/{slug}` and 3 `/journal/{slug}`; complete paths/status/title/canonical in route inventory. |
| Public CMS snapshot | 3 collections, 14 merged records: services 5, eyewear gallery 6, journal 3. Extracted from inline handover JSON without executing it. |
| Navigation | 1,069 href occurrences across 20 sitemap documents, including responsive duplicates; 19 unique destinations: 16 internal including one fragment, 3 external. No missing internal targets or fragments found. |
| Module graph | 55 public `.mjs` files, 1,584,651 bytes; 250 static import references, 21 literal dynamic imports and 12 module-string references. All 55 GETs succeeded. Scanner limits are recorded. |
| CMS file dependencies | 5 computed public `.framercms` URLs, HTTP 200, 35,557 bytes combined. These are separate from the module graph. |
| Homepage styles | 5 inline style blocks, 154,042 bytes. No linked external stylesheets observed across the route audit. |
| Responsive widths | `<810`, `810–<1200`, `1200–<1440`, `1440–<1920`, `≥1920` pixels; preserve the actual `.98px` CSS boundaries and both page/layout breakpoint hashes. |
| Images | 22 published `/images/` base files plus 3 default Framer icons; 44 observed image URLs including query variants. Audit downloaded only two JPEG samples, not the entire media library. |
| Fonts | 12 WOFF2 URLs: Manrope 400/500/600/700/800 and Inter 400 across 7 unicode subsets. 14 unique font-face rules include 2 Arial metric fallbacks. |
| Embedded graphics | 321 inline SVG instances, 10 unique markup bodies, across 21 HTML documents including the extra 404 probe. Preserve SVG IDs, fragments and data URIs. |

Existing behavior belongs in the baseline: `/visit` explicitly says requests are not submitted, has no HTML form, and its disabled “Send request” anchor has no href. Two journal “Further reading” anchors also lack href. Journal cards link to associated services/eyewear rather than the three article URLs; those article routes remain in the sitemap. `/` and `/eye-care` retain the generic “My Framer Site” title. Record these as existing behavior, not migration fixes.

## Direct extraction and rewrite design

1. **Freeze evidence.** Keep originals byte-for-byte with URL, UTC time, status, content type, redirects and SHA-256. Check that route HTML, module filenames and CMS resources belong to the same published build (observed generator `Framer cc6f8b6`, published November 12, 2026). Keep generated output separate from these originals.
2. **Capture the dependency closure.** Start with sitemap plus links, then HTML modulepreloads/entry, literal lazy imports and module strings, CSS URLs, all `src`/`srcset`, handover data, search metadata and computed CMS URL expressions. Use a JavaScript parser for stage 2 transformations; the audit's text scanner alone is not a completeness guarantee. Download only necessary public static resources; inventory rather than download any audio/video that could contain protected music.
3. **Map exact URLs to local files.** Use a manifest containing original URL, local path, MIME, hash and referring locations. Retain CDN host/path and filename under a local vendor namespace. Preserve query variants separately using the full query's SHA-256 in the filename; never strip `scale-down-to`, width or height. Check collisions, percent encoding and case. Resolve links against each original page URL before mapping to root-relative local routes; keep external links external and fragment/data URLs intact. Proposed paths are inventory values only, not created website files.
4. **Preserve executable structure.** Keep the ordered inline styles, class names, CSS tokens, SVG templates, SSR sibling variants, `#main`, `data-framer-hydrate-v2`, handover and appear-animation scripts. Keep the original module boundaries/import order and local React singleton. Rewrite import/export/dynamic import URLs, CSS/media URLs, runtime URL constructors, preload metadata and site-origin assumptions deliberately. Initially avoid rebundling, deduplicating markup or restructuring CSS. Retain the visible Framer badge in the fidelity baseline.
5. **Adapt the CMS loader narrowly.** Merely copying the five binaries is insufficient. The service, journal and eyewear loaders append `?range=from-to[,from-to]`, expect HTTP 200 and a specific concatenated byte length; this is not an HTTP Range request. Prefer a small, reviewed change to each exact emitted fetch helper: fetch/cache the complete local binary and reproduce its byte slicing/concatenation and existing decoder contract in the browser. Internal ranges are half-open; URL endpoints are inclusive. Preserve sorted/merged ranges, collection IDs, indexes, fields and error handling. This avoids needing a server or a special hosting responder. Pin the source hash and fail the transformation if its expected structure changes. No loader patch has been written in stage 1.
6. **Separate platform adapters.** Inventory and explicitly disable telemetry/error-reporting and the editorbar loader before any offline runtime verification. Do not download or invoke the editorbar. Record each behavioral exception; do not replace layout/runtime modules merely to remove platform branding or infrastructure.

## Local editing design

| Edit | Concrete original location / proposed edit point |
| --- | --- |
| Copy and route metadata | Route HTML plus emitted modules: homepage visible content/CSS in `fmQsDphilpU-c4rRuO9T3rx5gZCDqijuLFmPnIYlxyg.icbG3ORN.mjs`, metadata in `augiA20Il.lUf7pN7K.mjs`; title/canonical also occur in head/runtime metadata. |
| Shared navigation, footer, variants | `toplevel-deps.DVs-VnIi.mjs` and the corresponding SSR instances; retain route IDs and variant mapping. |
| Colours, type, spacing and widths | Inline SSR CSS token definitions and generated component CSS/module rules. Produce a token/selector map before editing. |
| Media | Exact URL manifest and matching HTML/module/CMS image fields, retaining intrinsic dimensions, crop, srcset descriptors and alt text. |
| Collection content | `audit/routes/cms-collections.json` provides readable existing field values/IDs. Example services: `RJ58wle3V` title, `EhSadHwkh` slug, `QXVbdYwSo` image. Preserve the binary loader/decoder contract or build a compatible local data adapter. |

HTML-only edits can be overwritten during hydration. A later editable layer should use readable local content/config files and deterministic transformations that update both SSR and corresponding page/CMS runtime data. It must prove that an intentional text/image edit survives hydration and client navigation. Pretty-printing emitted modules is possible; recovering the author's source structure is not established. The three sampled public source maps contain empty sources/source-content arrays.

## Platform and licensing boundaries

| Boundary | What can be retained / what does not transfer |
| --- | --- |
| CMS | Published records, schemas visible in modules and binary snapshots; no editor, drafts, access controls, history or automatic future publishing. Public snapshot coverage does not prove no other private records exist. |
| Forms | Current appointment UI is intentionally inert. A functional booking/submission backend would be a separately directed feature; `/thank-you` alone does not establish a working submission flow. |
| Analytics/editor | `events.framer.com/script?v=2`, runtime telemetry and `https://framer.com/edit/init.mjs` are platform services. They are not a local analytics/editor implementation. |
| Hosting | Preserve captured image/font variants and route output; Framer's SSR service, automatic image resizing/font subsetting, cache, redirects and deployment pipeline do not become local services. Only observed routes/404 behavior are known. |
| Rights/provenance | Public availability does not establish redistribution rights for photos, template/custom components or proprietary runtime. Preserve bundled copyright/license notices and record unknown provenance. The sampled Manrope font embeds SIL OFL 1.1; Inter identifies its authors but the sampled name table contains no license text. Collect applicable license files for vendored dependencies/fonts in a later migration. No paid exporter is required by this design. |

Framer's current official guidance is inconsistent: [data portability](https://www.framer.com/help/articles/porting-your-data-from-framer/) says published web files can be moved, while [self-hosting guidance](https://www.framer.com/help/articles/can-i-export-my-website-to-html-and-self-host-it/) says no standalone export is provided and identifies hosted dependencies. Both show September 15, 2026 updates. This plan relies on observed public files and explicit compatibility work, not a claim of official source export or blanket runtime licensing.

## Verification without a TCP listener

Stage 1 checks passed: 134 evidence-record byte lengths/hashes, all 55 module syntax parses (`node --check`, no execution), JSON inventories, route/status counts, graph closure apart from the deliberately excluded editorbar, and evidence links. These checks do not establish rendered or interactive parity; see [validation results](audit/validation.json).

- **Static first:** validate manifests, original hashes, route uniqueness/status mapping, local file/MIME coverage, every parsed import and URL reference, srcset descriptors, CSS rule order and breakpoint ranges, SVG fragments, binary lengths and collection field/record mappings. Parse JavaScript without executing it. Differences from originals must match a small transformation allowlist.
- **Browser, if made available later:** launch headless Chromium through Playwright's pipe transport, never a debugging port. Use a synthetic HTTPS origin and `context.route(...).fulfill()` from local bytes; no HTTP server, port forwarding or remote deployment. Block service workers, unmanifested requests, telemetry/editor endpoints and all write methods. The router contains same-origin HEAD probes: model these with synthetic local manifest headers only, never forward them to the network; stage 1 issued GETs only. Browser tooling is currently absent; no browser parity test has run.
- **Avoid a misleading test:** CMS interception must emulate ordinary static full-file hosting, not implement Framer's query-range service on the test's behalf. Verify the proposed client loader patch against that behavior, including multi-range and error cases.
- **Reference:** run frozen originals under their original virtual origin with only documented service stubs; run the localized candidate separately under static-file semantics. Fix viewport, clock, timezone and animation state. Record stubs and compare these two runs, rather than comparing the candidate to itself.
- **Parity matrix:** all 20 direct routes, unknown-path 404, client-side transitions into both CMS templates, menu open/close, FAQ toggles, horizontal row arrows, anchor scrolling and appear animations. Exercise widths 390/809/810/1199/1200/1439/1440/1919/1920 and reduced-motion settings. Smooth scrolling is gated at 1200px and disabled for reduced motion. Wait for fonts/images and controlled animation states; compare DOM structure, computed layout/styles and behavior. Screenshots may support verification only, never supply the implementation. Assert zero external runtime requests and no hydration/load errors. Inputs may be inspected locally; never submit them.

## Proposed phase boundaries

1. **Stage 1 — complete:** audit and plan only. Review this document and the inventories.
2. **Suggested stage 2 — only after user direction:** produce the frozen, locally addressed extraction, necessary CMS-loader compatibility patch and no-port verification harness. Acquire the remaining inventoried allowed media/fonts, preserve notices and supply a precise exceptions/parity report. Do not redesign, activate submissions, start a server or deploy. Exit when dependency closure and available static/browser checks pass; unresolved parity is reported rather than assumed.
3. **Later editable layer:** map stable content/tokens, create readable edit sources that synchronize SSR and hydration, and prove representative edits persist across route changes. Review separately before broader refactoring or fixing existing site behavior.
4. **Optional future services/hosting:** real booking, CMS authoring, analytics, hosting configuration or deployment require their own direction. No such work is part of stage 1 or implicitly authorized here.

## Evidence index

- [Route summary](audit/routes/summary.json), [full routes](audit/routes/route-inventory.json), [CSV](audit/routes/routes.csv), [links/issues](audit/routes/link-issues.json), [CMS records/field map](audit/routes/cms-collections.json).
- [Asset inventory](audit/assets/asset-inventory.json), [flat proposed URL map](audit/assets/proposed-local-url-map.json), [license evidence](audit/assets/licensing-evidence.json), [font evidence](audit/assets/font-name-metadata.json), [sample GETs](audit/assets/sample-get-evidence.json).
- [Runtime findings](audit/runtime/FINDINGS.md), [module graph](audit/runtime/module-graph.json), [computed CMS/source-map references](audit/runtime/runtime-resource-edges.json), [extra-resource GET evidence](audit/runtime/extra-resource-fetches.json), [CMS range contract](audit/runtime/cms-range-loader-evidence.json), [behavior excerpts](audit/runtime/behavior-evidence.json), [route runtime metadata](audit/runtime/all-route-runtime.json).
- [Consolidated manifest](audit/manifest.json) and [static validation results](audit/validation.json).
- Raw HTML, modules and limited media samples remain under `audit/` for inspection. They are audit evidence, not an implemented or runnable local site.
