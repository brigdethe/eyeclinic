# Frozen published frontend reference

This folder contains original public response bodies captured for stage 2 of the Morrow Optometry migration. It is a reference dataset, not a localized or runnable website. Original HTML, CSS, JavaScript imports, media URLs, hydration data, license comments and static CMS bytes remain unchanged.

`manifest.json` is the combined URL-to-file ledger. The route and resource submanifests retain source provenance, response statuses, headers, timestamps, exact URL paths/queries, byte lengths and SHA-256 hashes. Expected HTTP 404 responses are captured evidence, not failed downloads. Distinct query URLs have distinct physical snapshot paths.

The frontend scope includes rendered journal/service routes and browser-consumed static CMS files. It excludes backend implementation, server-side CMS, analytics/editor services and appointment submission. Original references to excluded services remain present as source data; no such service was executed by this capture. Refer to the exclusion ledger for details, including optional debugging resources and media policy.

Verified stage-one response bodies are reused with their original acquisition timestamps. New public static-asset GETs are identified separately. No original code is executed server-side, and no local server, TCP port, deployment or push is used.

`SHA256SUMS` covers every other file in this reference tree, including the manifests and this document. Its own hash is stored outside the tree in `stage2/freeze-seal.json`. The completed tree is made locally read-only; hashes provide portable integrity checks beyond local file permissions. Capture scripts and independent verification results live outside this folder under `stage2/`.

Localization, compatibility patches and editability work have not begun. The original URL references require a later, explicitly directed phase before this frontend can run independently of its published origin.
