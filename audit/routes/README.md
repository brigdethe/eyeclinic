# Public route and content audit

Observed 2026-12-29 UTC using public HTTPS GET and local parsing. No site code executed; no forms submitted.

- Sitemap: 20 entries, 19 HTTP 200 and `/404` HTTP 404. All canonicals equal their sitemap URL. No redirect occurred for tested sitemap URLs.
- One deliberately nonexistent path returns HTTP 404 and canonical `/404`, without redirect. It is excluded from sitemap and link counts.
- Robots permits all crawling and names the public sitemap.
- Three inferred CMS collections expose 14 unique records: 5 eye-care services, 6 eyewear gallery images, 3 journal articles. Decoded source data, image references, rich-text pointers, record IDs, slugs, prices, durations, and proposed field names are captured. Drafts/hidden content are unknown.
- The 20 sitemap HTML responses contain 1,069 anchor href occurrences (responsive duplicates included), resolving to 19 unique destinations: 16 internal URL destinations across 15 pathnames, plus 3 external URLs. The single fragment `/eye-care#appointments` has a real matching target.
- No empty href, bare `#`, `javascript:` href, href to `/404`, missing fragment, or internal href outside the sitemap was found. Three anchor elements omit href: disabled Send request on `/visit`, and fallback Further reading Practice notes on two journal pages.
- Five sitemap paths have no incoming HTML anchor: the three `/journal/*` details, `/thank-you`, `/404`. Journal cards instead link to associated service/eyewear pages. This is source behavior and may be intentional.
- `/visit` renders inputs outside a form and an inert disabled Send request. `/thank-you` explicitly describes a fictional demo with nothing submitted/booked.
- Homepage and eye-care index have generic title `My Framer Site`.

See [summary.json](summary.json) for compact authoritative findings, [route-inventory.json](route-inventory.json) for headers/timestamps/hash/status/canonicals/headings/links/controls, [link-inventory.json](link-inventory.json) for complete destinations, [cms-collections.json](cms-collections.json) for merged public record data and proposed editable fields, and [cms-public-records.json](cms-public-records.json) for source query projections. Raw `page-*.html` preserves each fetched public document.

External destination availability, browser-only hydration, menus and interaction transitions were not verified by this route-only pass. Unlisted/unlinked routes beyond the public sitemap and observed links cannot be proven absent.
