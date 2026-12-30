# Public asset and font audit

Audit date: 2026-12-29 UTC. Source: <https://morrowoptometry.framer.website/>. This is a read-only public-source audit. Site content and downloaded modules were treated as data and were never executed.

## Discovery scope and exact counts

The final inventory scans all **20 sitemap routes plus one deliberate missing-route response (21 HTML documents)** from `../routes/route-inventory.json`, **55 public published JavaScript module graph nodes** from `../runtime/module-graph.json`, and **five computed public CMS binary dependencies** from `../runtime/extra-resource-fetches.json`. CMS files were scanned for bounded textual media literals; they were not treated as executable JavaScript despite their MIME type. This is static discovery, not a browser network trace; future CMS records, editor-only originals, conditional runtime paths, and undiscovered routes may add resources.

| Inventory | Count |
| --- | ---: |
| Site image base files under `/images/` | 22 (21 JPG, 1 PNG) |
| Default Framer icon base files | 3 PNG |
| Total distinct raster base URLs | 25 |
| Exact observed image URLs, including query variants and icons | 44 |
| Font file URLs | 12 |
| Unique `@font-face` declarations | 14, including 2 local Arial metric fallbacks |
| Image elements across the 21 HTML documents | 142, including breakpoint duplicates |
| Inline SVG instances across those HTML documents | 321 |
| Unique inline SVG markup representations | 10 |
| CSS `url()` references across HTML and all 55 modules | 264 occurrences |
| Unique inline SVG data URI literals in scanned CSS/modules | 7 |
| External stylesheet links in the 21 HTML documents | 0 |
| Discovered complete audio/video media URLs | 0 |

Seven data URI literals include generic Framer UI/badge assets; their presence in a module does not prove each is painted on every route. No protected music/audio or video was downloaded. No forms were submitted, services changed, ports opened, or servers started.

## Files intended for review and reuse

- `asset-inventory.json`: grouped base sources, every exact observed URL, source references, original-candidate URLs, query pairs, local mapping proposals, fonts, counts, and runtime cross-references.
- `proposed-local-url-map.json`: flat exact source URL to local URL proposal; 68 entries = 44 image + 12 font + 7 inline + 5 CMS. This is not an installed asset tree.
- `image-elements.json`: every image's route, `src`, `srcset`, `sizes`, intrinsic dimensions, alt text, object fit, and object position.
- `inline-svg-inventory.json`: source SVG markup and hashes; keep markup and IDs intact.
- `css-url-references.json`: complete CSS URL values, retaining embedded parentheses and SVG data URIs.
- `resource-links.json`: HTML script/preload/icon links and route context.
- `source-fetches.json`: this agent's initial 50 module GETs and hashes; the final union of 55 is recorded in `../runtime/module-graph.json`.
- `sample-get-evidence.json`: four sample GET results, headers, byte counts, hashes, and verified JPEG dimensions.
- `font-name-metadata.json` and `licensing-evidence.json`: font name table evidence and two embedded JavaScript component license notices.

## Responsive images and source dimensions

Public CDN base URLs, formed by removing query and fragment, are **source candidates**, not proof of editor-original dimensions or reuse rights. The exact observed URL variants must remain distinct. For example:

- Base hero: `https://framerusercontent.com/images/zOuOQF0Og3OmxXq6RnmWXTMVDvg.jpg` returned JPEG **736 × 736**, **78,006 bytes**, HTTP 200.
- Its observed `?scale-down-to=512&width=736&height=736` variant returned JPEG **512 × 512**, **57,735 bytes**, HTTP 200.
- The 5-variant large image `zIbg74cR96LIvJHyOLFhJCsGlnk.jpg` is referenced with source metadata **5302 × 3508** and `scale-down-to=512`, `1024`, `2048`, `4096`, and unscaled width/height variants. Its bytes were not downloaded in this audit.
- `ZNoy2EuBZPp3LFK6Cq0JbqCE.png` is referenced as **1672 × 941**, with 512, 1024, and unscaled variants. Its bytes were not downloaded.

The source uses responsive `sizes` expressions at 810, 1200, 1440, and 1920px boundaries; retain the full strings in `image-elements.json`, descriptor widths, crop positions, object fit, alt text, and loading attributes. Some source images are only roughly 736px wide, so faithfully preserving them also preserves that fidelity limit.

## Fonts and observed rights signals

**Manrope**, normal style, has separate public WOFF2 files for weights **400, 500, 600, 700, 800**. All use `font-display: swap`. The sampled weight600 file is **32,148 bytes**, version **4.505**, and carries a name-table **SIL Open Font License1.1** notice and Manrope Project Authors copyright. Other Manrope weights were inventoried but not individually downloaded or inspected.

**Inter**, normal style, weight **400**, has **seven WOFF2 Unicode subsets**: Cyrillic extended, Cyrillic, Greek extended, Greek, Latin extended, Latin, and Vietnamese. The Latin sample is **27,380 bytes**, version **4.000**, and names the Inter Project Authors copyright. That particular subset's name table had no name IDs13/14 license entry. A full family license file was not retrieved. Do not drop Unicode ranges when localizing the font URLs.

`Manrope Placeholder` and `Inter Placeholder` use local Arial with source ascent/descent/line-gap/size overrides. Their metrics are part of the loading behavior and should remain.

The published Framer bundle contains Emotion MIT and React MIT component notices. The site footer has a 2026 Morrow Optometry copyright notice. These are recorded in `licensing-evidence.json`; none establishes a blanket license for the full Framer runtime, design, photographs, custom components, or copy. No per-image author, stock attribution, license receipt, or explicit reuse grant was established. Public accessibility alone is not rights clearance.

## Deterministic proposed local mapping

For each exact HTTP URL, use `/assets/vendor/<host><original-path>` and insert `--q-<first12hex-of-SHA256(exact-query-bytes)>` immediately before the file extension when a query exists. Retain an exact source-to-local manifest. Query parameter order and encoding remain part of identity; do not sort or decode them to form filenames. Rewrite each `src`, `srcset`, CSS URL, and font source separately. The algorithm was checked for collisions over this inventory.

Keep inline SVGs, data URIs, and SVG IDs intact. A URL fragment belongs to the reference, not the fetched bytes: rewrite its external file and reattach the original `#fragment`. Fragment-only `url(#id)` and `href="#id"` references must remain local references. No static fragment-only CSS URL was discovered in the inventory, but the mapping rule covers them.

## Framer dependencies and migration boundaries

The five `.framercms` resources were publicly GET-accessible and totaled **35,557 bytes**. Their URLs and proposed local base mapping are included, while request evidence stays in the runtime audit. The CMS loader uses a proprietary `?range=from-to[,from-to]` query contract that returns exact sliced/concatenated bytes with HTTP 200. Copying binaries to an ordinary static directory does not reproduce this behavior; a faithful local query handler or a narrowly reviewed loader patch is required. Preserve immutable original binaries and their hashes until that choice is verified.

The visible HTML also references `https://events.framer.com/script?v=2`, and the published module emits page-view analytics. The main module includes Framer editor initialization; the runtime graph includes Framer free-plan badge code. These are service/runtime decisions, not image/font files, and are detailed in the runtime audit. No form backend or private API was tested here.

Demonstrated public retrieval consists of route HTML, published modules, five CMS dependencies, empty sampled source maps, and the four media/font samples. It does not demonstrate an editable Framer project export, original design source, template ownership, a complete standalone exporter, or a guarantee that hotlinked Framer services will remain available. Three runtime source-map samples returned empty source arrays, so they do not recover authored TSX/React sources. Official Framer export documentation is conflicting as recorded by the root audit; direct GET evidence is the concrete basis for this inventory.
