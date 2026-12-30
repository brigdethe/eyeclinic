# Published runtime audit — 2026-12-29

Scope: public HTML/module/static CMS HTTP GET only; downloaded JavaScript was read as text and never executed. No browser runtime was available. No server/listener, site implementation, form submission, deployment or private API access occurred.

## Direct extraction conclusion

A direct migration of the published delivery artifact is feasible: retain each original SSR HTML document, inline CSS and responsive/appearance data, and the original compiled ESM graph. This is materially different from re-creating layout from screenshots. Public output does **not** provide a recovered Framer editor project, authored React/TypeScript source tree, CMS authoring backend, or original build pipeline. Three referenced source maps tested return 200 but contain empty sources/sourcesContent arrays (74 bytes each).

The current snapshot is sufficient to retain published responsive markup and runtime behaviors, subject to URL rewrites and the CMS byte-loading adaptation below. Actual hydration/navigation/layout parity remains untested until an explicitly authorized browser verification stage.

## Entry and graph evidence

- Homepage: 332,838 HTML bytes; 767 start tags; 1,181 class tokens / 228 distinct class names; 14 IDs; 466 `data-framer-name` attributes. Examples include `main`, `care`, `details`, `overlay`, `template-overlay`, `__framer__handoverData`; classes include `framer-OpONZ`, `framer-Oh8Mk`, and generated per-element classes.
- Five style blocks total 154,042 UTF-8 bytes: font CSS 3,601; breakpoint hide CSS 820; SSR component CSS 149,499; two HTML-style blocks 77/45. No external stylesheet entry is needed to replace these rules. Per-element inline styles and design token variables must remain intact.
- Twelve script elements: one main async ESM entry `script_main.CYbfar7S.mjs`, one external Framer event script, inline scheduler/link/appearance helpers, two appearance data payloads, and serialized CMS handover data. Main entry has 18 modulepreloads.
- Main route table has 14 route records: `/`, `/eye-care`, `/eyewear`, `/practice`, `/fees`, `/visit`, `/journal`, `/privacy`, `/accessibility`, `/terms`, `/thank-you`, `/404`, `/eye-care/:EhSadHwkh`, `/journal/:YQZfkMJEr`. The latter two use CMS collection IDs `Y3PSWdst6` and `spbpiPaOn`. Locale is English `en-US`/`default`; serverDatabaseClient is undefined.
- Literal import/string graph closure: 55 fetched .mjs modules, 1,584,651 bytes; 250 static import/export edges, 21 dynamic literal imports, 12 additional .mjs string-reference edges. All nodes fetched successfully. All modulepreload/main script URLs in the 21 audited route/error HTML documents are already covered; none missed.
- Module scanner is text based, not a JavaScript AST. One computed import remains in generic Framer runtime (`import(/* @vite-ignore */ n)`), fed by registered loaders; this is not proven active for this site. Source maps/assets/computed CMS resources are separate inventories. No external bare import unresolved in captured graph. The sole deliberately omitted literal import is optional on-page editor `https://framer.com/edit/init.mjs`. Framer analytics script is inventoried, not fetched/executed.

## Responsive behavior

Main page + shared layout each define five variant/hash ranges: <=809.98px; 810–1199.98px; 1200–1439.98px; 1440–1919.98px; >=1920px. Keep both page and layout hash arrays and the generated CSS hide rules. Other component/text media rules also use <=809, 810–1199, 1200–1919, >=1920. An impossible `max-width:-1px/min-width:0` hide rule is generated output, not an additional usable layout.

Published mobile layouts change flex/grid directions, spacing and content widths; retaining CSS is required. A `MorrowSmoothScroll` component enables Lenis only at its configured minimum width (default 1200) and without reduced-motion preference; smaller/reduced-motion screens use native scrolling.

## Hydration and interactions

`#main[data-framer-hydrate-v2]` contains routeId, locale, breakpoints and CMS path/item data on detail pages. Main entry reads this JSON, preloads its page, rewrites responsive classes, and calls the React hydrateRoot export. Removing or changing hydration identifiers can switch rendering path or produce mismatches. `__framer__appearAnimationsContent`, `__framer__breakpoints`, the inline animator, appearance IDs and reduced-motion helper coordinate initial effects and motion handoff.

Framer runtime reads `__framer__handoverData` into query/collection-utility caches, consumes individual entries, then removes its script. This data accelerates the initial rendered route only; it cannot replace complete CMS files for subsequent SPA navigation or uncached queries. On parse failure runtime explicitly falls back to network. The snippets module has empty snippet arrays; no site custom snippets were found there.

Observed as source/SSR evidence, not browser-tested clicks:

- Shared mobile/tablet navigation menu variants attach onTap handlers and open/close labels in `toplevel-deps.DVs-VnIi.mjs`; menu SSR has two responsive copies, not duplicate visible desktop menus.
- Horizontal service-row arrows in `MorrowRowArrows.281gxxlp.mjs`: button disabled at boundaries, one-card/half-row/custom distance, 460ms cubic animation, ResizeObserver/scroll updates; reduced motion sets scrollLeft directly.
- FAQ `Question Button` components on service and visit pages toggle Closed/Open variants using onTap; `/visit` has nine FAQ buttons plus two menu copies in SSR.
- Visit has two native inputs and two selects, zero form elements, zero submit handlers. `Send request` is a generated Disabled anchor without href. Text says requests are not submitted. No backend or thank-you redirect should be invented during faithful migration; `/thank-you` is a published fictional demonstration route.
- Anchors route through Framer client router, preserving ordinary SSR href navigation as fallback. Nested-link helper is present but homepage has zero `data-nested-link` elements. Route runtime also includes same-origin HEAD probes for routing/redirect decisions; audit did not issue HEAD requests. On a future local host these must resolve consistently with the copied route files.
- No audio/video/iframe elements found in the audited route HTML. No media was downloaded by this runtime audit.

## Critical CMS binary dependency

Five explicitly constructed public `.framercms` files were fetched with GET, all 200 `application/javascript`, total 35,557 bytes; despite MIME, these are binary serialized records/indexes and must be handled as bytes. They cover Services, Journal and the eyewear page's E7zISQoS3 collection.

The three bundled copies of range fetch helpers are:

| File | Helper | Byte offset in saved UTF-8 JS text (ASCII before helper) |
| --- | --- | --- |
| `Y3PSWdst6.oB5WFtFD.mjs` | `async function T(e,t)` | 4709 |
| `spbpiPaOn.BzUN87pO.mjs` | `async function w(e,t)` | 4704 |
| `w7V-nZffvtu9i0wU-EsNClL-0prguP6ED6PjHG2t-9E.BrDR1v3Z.mjs` | `async function mn(e,t)` | 13054 |

Each accepts `{from,to}` ranges where `from` is inclusive, `to` exclusive, sorts and merges overlap/adjacency, requests query `?range=from-(to-1),...`, requires HTTP 200, and checks the returned body length equals the sum of merged ranges. It splits the **concatenated requested bytes** back into original request order using a chunk buffer. A static host that ignores the range query and returns the full file will fail the exact length check.

Verified public example: Services index `?range=0-144,289-428` returns 200 and exactly 285 bytes, byte-for-byte equal to full-file `[0:145] + [289:429]`. This demonstrates inclusive query endpoints and multi-range concatenation.

Recommended future local adaptation: narrowly rewrite those three original helpers to fetch the mapped full local binary URL, then use the same range merging/reordering/decoding contract against local bytes. Preserve binary lengths, reject invalid/out-of-bounds ranges, preserve error propagation. Existing fetch retry helper retries network failures and status 408/429/500/502/503/504 up to three retries with jittered exponential delay; retain that behavior. Existing DataLoader batches up to 250 record pointers and caches by pointer; full scans prime item caches. Index data loaders also cache their promises. An optional full-file promise cache should clear failed promises before retry so a transient failure is not permanent. No patch implemented in Stage 1.

Keep CMS URLs as explicit mapped resource edges; rewriting only HTML and static import specifiers misses `new URL(relative, original-public-module-base).href.replace('/modules/','/cms/')`. Using each final resolved local URL directly is less fragile than preserving its CDN base-string arithmetic. Validate against a static fixture that ignores queries and returns full-file bytes, so browser interception cannot accidentally conceal the dependency by emulating Framer's range service.

## Local editing boundary

Simple exact text/image/link/style edits can persist only when applied coherently to **both** SSR delivery and hydrated compiled source. Example: page heading text is present in the page HTML and its page module literal; shared navigation/footer text resides in all affected SSR pages plus `toplevel-deps`; CSS is duplicated in SSR style blocks and component/page module rule arrays. Image src/srcSet/background CSS and bundled CMS record values can also have multiple copies. Editing only HTML risks mismatch warnings, replacement or stale text after client navigation.

A practical editable migration would keep an immutable raw snapshot plus a small local structured patch manifest containing exact source file/node/property matches, expected occurrence counts and replacement values. A build-time transformer can derive both the SSR documents and the compiled-module literals/CSS from that same manifest, asserting original hashes/matches and keeping route IDs/class/data hashes unchanged. This is an editing layer over published generated code, not recovery of authored source.

CMS edits are a harder boundary: binary chunks have typed fields and indexes/pointers with byte offsets. Plain string replacement can corrupt lengths, indexes and pointers. A single local content source must regenerate consistent CMS chunks/indexes plus SSR/handover records (or deliberately replace the original collection adapters while preserving rendering interfaces). Without such a tested serializer/adapter, retain captured CMS bytes and describe CMS content as frozen. No claim of a convenient original-source project is justified by public export alone.

## Evidence files

- `home.html`, `home.headers.txt`, `html-inventory.json`, `inline-script-*.txt`: original homepage entry and parsed inline data.
- `module-graph.json`, `modules/*.mjs`: URL/specifier/kind/offset graph, status/bytes/hash and original compiled text.
- `all-route-runtime.json`: per-route CSS/style/script/module/control/hydration/class/data inventory; cross-check reports zero missing HTML module URLs.
- `runtime-resource-edges.json`, `extra-resource-fetches.json`, `cms/*.framercms`: computed resource derivation and byte/status/hash evidence.
- `cms-range-loader-evidence.json`, `cms-range-query-sample.json`, `cms/range-query-sample.bin`: exact loader excerpts and independent multi-range byte comparison.
- `behavior-evidence.json`: short original-code excerpts with file names and character offsets.
- `sourcemaps/*.map`: empty referenced source-map samples.

Limitations: no runtime/browser interaction or screenshot comparison; no fonts/images audit here (separate asset audit); literal-scanner rather than AST closure; no proof optional generic loader paths cannot load more code under every environment. All runtime modifications and migration implementation remain pending.
