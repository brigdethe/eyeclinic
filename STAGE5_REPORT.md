# Stage 5 — minimal React + TypeScript adapter

Complete: strict compilable TS/TSX, Vite library build, typed integration APIs for all 20 routes, typed local addition content, a real hook-using TSX component, and an optional integrated output. The build emits `authoring-dist/index.js` (~2.64 kB), with the original emitted React module kept external. No second React/ReactDOM runtime is installed or bundled. The existing migrated React 18.3.1 and renderer were inspected in the intercepted browser before constructing this adapter.

`npm run build` now builds the baseline plus the separate authoring library. `npm run typecheck`, `npm run build:authoring`, `npm run verify`, and `npm run verify:authoring` pass. All 146 `site/` files remain byte-for-byte identical to the parity-tested baseline. Frozen originals also pass their existing integrity checks.

`npm run build:integrated` creates the separate `site-authoring/` working copy: it adds only an extension bootstrap to the 20 HTML documents and copies the authored bundle, reusing original page/runtime/assets. The extension mounts outside Framer's hydration-owned `#main`, observes route events, and renders `null` by default. `src/LocalAddition.tsx` compiles a real React counter; enabling its typed content is an explicit visual change. No iframe, baseline rebundling, fabricated original TSX or site reconstruction is used.

Quota limit: no new TSX browser mount/counter or integrated-copy screenshot checks were run. The no-default-visual-change design is supported by the disabled/null source and unchanged baseline hashes, not a new browser parity claim for `site-authoring/`. Existing CMS text still requires synchronized SSR and decoded client-data editing; TypeScript content controls new additions, not a recovered Framer CMS/editor.

See `authoring/README.md` for editing and commands. TypeScript declarations and JS intermediate output are generated under `authoring/.compiled/`; Vite outputs and the integrated copy are ignored build artifacts. No server, ports, paid service, commit, push, deployment or Eyeclinic change occurred.
