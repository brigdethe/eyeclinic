# Frozen frontend verification

Result: **PASS**; 0 errors and 5 documented metadata/scope limits.

Verified original file hashes, exact URL/query identities, HTTP status/MIME metadata, literal lazy imports, inline parent preservation, complete tree checksums, external seal and read-only modes.

| Coverage | Verified |
| --- | --- |
| Original stage1 files unchanged | 254 |
| Captured response bodies | 144 |
| Captured response bytes | 16358015 |
| Sitemap routes / diagnostic 404 / discovery documents | 20 / 1 / 2 |
| Modules / exact image URLs / fonts / static CMS | 55 / 44 / 12 / 5 |
| Search JSON / captured maps / excluded maps | 2 / 3 / 49 |
| Literal dependency edges | 283 |
| Independent HTML/CSS/media reference occurrences | 2397 |
| Inline style / script / SVG instances | 105 / 204 / 321 |
| Sealed tree files / checksum lines | 149 / 148 |

Full check evidence and exact URLs are in [result.json](result.json); independent reference occurrences are in [reference-scan.json](reference-scan.json).

- 11 reused stage1 resource bodies have no recorded final response URL; manifests retain null plus an explanation. Original per-request timestamps and some full response headers were also unavailable and remain explicitly unasserted; byte/hash preservation is independently checked.
- No browser rendering, interactions, form submission, network replay, server, ports, deployment, private APIs or captured-code execution was performed. A complete frozen file ledger does not establish a working local app.
- One runtime computed dynamic import uses document link hrefs. Literal module edges and original published HTML/module bytes are covered; arbitrary computed, user-triggered, worker, WASM or future network requests are outside static scanner proof.
- Original absolute URLs, analytics/editor references and backend behavior remain as source evidence. Exclusions do not recreate or activate a backend. Public CMS binary capture does not establish private CMS/admin access or local range-query compatibility.
- Independent scanner parses resource-bearing HTML attributes, srcset candidates, CSS url() patterns and literal media URLs in original route/module/CMS bytes. It is not a full JavaScript AST or browser execution trace; broad URL literals and computed endpoint classification are recorded by resource capture's scanner.

The verifier only reads captured code as bytes/text. It does not execute it. No localization, rewriting, patching, app scaffold, backend recreation, browser/server startup or deployment is part of this result.

Re-run: `python stage2/verification/verify_snapshot.py`.
