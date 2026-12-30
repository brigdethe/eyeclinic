# Stage 2 — original frontend capture only

User clarification supersedes the broader future options in the historical stage-one plan: the target is frontend visual and behavioral parity only. No backend, server-side CMS, analytics integration or appointment submission is wanted.

This stage freezes original published files as data under `frozen-reference/`. Route HTML retains its original inline CSS/scripts; modules retain their imports, lazy loading, original URL literals, license notices and CMS loader code. Physical snapshot filenames distinguish exact query URLs but do not change file contents. Static CMS binaries are browser data dependencies, not a CMS server implementation.

Existing stage-one bytes are reused only after hash verification. Missing allowed static assets are retrieved with public HTTPS GET and recorded individually. No downloaded JavaScript is executed server-side. No browser, local server, TCP port, forwarding, deployment, push, paid exporter, private API or form submission is part of this work. `/workspaces/eyeclinic` is outside the task and is not accessed.

Retrieval exclusions must be explicit in the manifests: platform analytics/editor/backend endpoints, external navigation targets and optional non-runtime debugging files. No protected music/audio or unknown sound-bearing media is fetched. Original references to excluded services remain in the frozen source as inert data; their presence does not activate those services during capture.

Localization, URL rewrites inside content, loader compatibility patches, readable editing interfaces, scaffold/build tooling and browser parity checks belong to a later user-directed phase. Stage 2 stops after capture, inventory comparison and independent static verification.

Work is divided between GPT-6.1 Sol agents with separate write scopes: routes, resources, and independent verification. The parent assembles the combined manifest, report and hash seal, then makes the reference tree locally read-only. Collection and verification scripts remain outside the frozen tree.
