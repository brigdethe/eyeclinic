# Stage 2 — frozen original frontend capture

Stage 2 captures original published files only. No localization, URL rewriting inside content, runtime compatibility patch, editability layer or application scaffold has been created. The clarified target remains frontend visual and behavioral parity, with no backend, server-side CMS, analytics integration or appointment submission.

## Captured originals

The [combined manifest](frozen-reference/manifest.json) records **144 response bodies, 16,358,015 bytes**. Every body has an exact requested URL, path/query, HTTP status, content type, byte length, SHA-256, physical snapshot path and provenance. Response headers, final URLs and acquisition timestamps are retained where originally recorded; missing metadata is explicitly identified.

| Original response category | Bodies | Detail |
| --- | ---: | --- |
| Sitemap route HTML | 20 | 19 HTTP 200; `/404` retains HTTP 404. Includes all five service and three journal detail routes. |
| Diagnostic route HTML | 1 | Separate unknown-path HTTP 404 evidence. |
| Discovery | 2 | Original `robots.txt` and `sitemap.xml`. |
| JavaScript modules | 55 | Original runtime, shared, page, lazy-route and CMS utility modules. |
| Images | 44 | Every enumerated exact image URL, preserving query variants independently; 25 raster bases including icons. |
| Fonts | 12 | Original WOFF2 files. |
| Static CMS files | 5 | Browser-consumed original binaries; no CMS server or loader changes. |
| Search data | 2 | Public search index and fallback JSON. |
| Diagnostic source maps | 3 | Existing stage-one samples, preserved as data. |

The 21 HTML bodies preserve **105 inline stylesheet blocks, 204 inline scripts and 321 inline SVG instances**. Seven inventoried data URIs remain in their original parents. No external stylesheet files were found. Original markup, styles, module imports, embedded URLs, hydration data and bundled license notices are unchanged. The snapshot is not yet a standalone local frontend.

**89 bodies** were copied from hash-verified stage-one evidence; **55** missing static resources were captured by public HTTPS GET: 43 image variants, 10 fonts and two search JSON files. The new GETs were restricted to the published static-resource host and allowed response types. No website JavaScript was executed server-side.

## Exclusions and provenance limits

The combined manifest separates **51 retrieval exclusions** from **45 non-request or delegated reference classifications**. Exclusions comprise 49 additional non-runtime source maps, the Framer analytics script and the optional editor loader. Namespace strings, documentation/navigation URLs, URL-construction bases and route references are classified separately; captured routes are not globally marked excluded.

No concrete audio/video resource URLs were observed in the inspected source scope, and no audio, protected music or unknown sound-bearing media was downloaded. There are no individual media URLs to list as exclusions. Generic runtime capabilities do not establish active media requests.

For 66 reused resource bodies, exact original per-request timestamps were not recorded; 11 also lack a recorded final response URL. Those fields remain explicitly unasserted rather than inferred from request URLs, file times or batch timestamps. Their original bytes and hashes are verified. Route discovery redirect history was likewise absent from the original discovery metadata and is marked unrecorded.

## Verification and freeze

Three scoped GPT-6.1 Sol agents handled route capture, resource retrieval and independent verification. **Final independent verification passed with zero errors**, including the combined manifest and sealed tree; five scope/provenance limitations remain documented. [Independent results](stage2/verification/result.json) and the [verification report](stage2/verification/REPORT.md) check the stage-one URL inventories, hashes, file formats, path/query identities, collision freedom, literal module edges, inline-parent preservation and source-reference coverage. All **254 existing stage-one audit/plan files** remain unchanged. The static scanner accounts for 2,397 resource-reference occurrences and 283 recorded module edges, including the explicit editor exclusion.

The complete reference tree is locally read-only: files `0444`, directories `0555`. [SHA256SUMS](frozen-reference/SHA256SUMS) covers 148 files; the checksum file itself is the 149th reference-tree file, with its hash recorded in the external [freeze seal](stage2/freeze-seal.json). Local permissions and the portable checksum ledger serve different integrity purposes.

This establishes capture completeness against the enumerated static inventories, not rendered or interactive parity. No browser was run. Computed future runtime requests are outside static scanner proof. Original platform references and the CMS range-query loader remain untouched as reference data; any frontend-only localization or compatibility work requires a later phase.

No server, TCP listener, port forwarding, deployment, push, paid service, private API or form submission was used. `/workspaces/eyeclinic` was not accessed. **Stopped after capture and verification, before localization/editability.**
