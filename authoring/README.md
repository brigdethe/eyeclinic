# Stage 5 — incremental React + TypeScript authoring

The original Framer project/TSX was not extracted. `site/` remains the exact localized emitted frontend: generated HTML/CSS, compiled browser React modules and static data. This folder adds new, compilable TS/TSX integration points without converting or rebundling that baseline.

Commands (all offline after dependency installation; no server):

- `npm run typecheck`: strict TypeScript checking.
- `npm run build:authoring`: TypeScript emits classic `React.createElement` calls, then Vite library mode builds only the additions into `authoring-dist/index.js`.
- `npm run verify:authoring`: confirms all 146 baseline files retain their recorded hashes and the bundle imports the original runtime instead of bundling React.
- `npm run build:integrated`: creates `site-authoring/`, an opt-in copy with the new module mounted outside Framer's `#main`. The original `site/` is untouched.
- `npm run verify`: existing static checks and in-memory tests. It does not render the TSX addition.

`src/runtime.ts` initializes and reuses the original emitted React 18.3.1 and its renderer. Only React *types* are dependencies; no second React/ReactDOM runtime is installed. Vite resolves the typed `@morrow/emitted-react` contract to the same original module URL used by Framer. Do not replace this with a normal bundled React import. Never call `hydrateRoot` on `#main` or mount a new root inside it.

`src/routes.ts` exposes all 20 typed route paths. `RouteAdditions` maps paths to typed React components. `mountRouteAdditions` renders into a separate host and observes the original `framer:pageview` event and history navigation. `mountComponent` exposes a typed component integration point with an ownership guard. This adds components alongside the migrated frontend; it does not replace the original router/pages.

`src/LocalAddition.tsx` is an actual TSX component using the shared React `useState` hook. It returns `null` by default, so the integrated copy is designed to retain default visuals. To try the new component, set `content.enabled=true` in `src/content.ts`, edit its typed text and rebuild the integrated copy. That opt-in visibly adds a small counter on the home route. Register more components in `routeAdditions` using the typed route keys. No iframe is used.

For existing baseline text, continue using root `edits.json` and `npm run build` to synchronize SSR and emitted literals. For styles, edit root `styles.local.css`. CMS-backed original text still requires synchronized SSR and decoded client-data changes; the generic text tool deliberately refuses unsafe edits. The typed `content.ts` controls the *new addition*, not all original CMS content. If you intentionally change the baseline, review/update `authoring/baseline-hashes.json` deliberately after parity review, rather than silently accepting new hashes.

Validation completed: strict typecheck, Vite build, integration generation and original-file hash verification. The shared original runtime was inspected in the intercepted browser before adapter construction. To conserve quota, the newly compiled TSX mount/counter has **not** been browser-executed; default-null output is compiled and checked, not claimed as a new screenshot parity result. The optional `site-authoring/` integration is likewise not screenshot-tested. This distinction matters even though `site/` itself remains byte-identical.

Implementation references: [Vite library mode](https://vite.dev/guide/build.html#library-mode) and [TypeScript classic JSX emission](https://www.typescriptlang.org/tsconfig/jsx.html).
