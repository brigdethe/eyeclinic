# Kountry Eyecare

Requires Node.js 22.12+ and npm.

```sh
npm ci
npm run dev                 # http://127.0.0.1:5173
npm run build               # typecheck, then create a fresh dist/
npm run preview             # http://127.0.0.1:4173
```

`npm run serve` also previews `dist/`. Add `-- --port 8000` to choose a port.
Both servers bind to loopback. Refresh the development page after edits;
socket-based hot reload is disabled to preserve the site's local request guard.

`site/` is the single source for the final Kountry site's 20 HTML routes,
styles, fonts, responsive images, emitted React/Framer modules and static CMS
data. The build copies these files without rebundling the existing runtime.
Edit `site/local-edits.css` for style overrides. Existing content lives in the
HTML and matching emitted modules; keep both synchronized to survive hydration.
CMS copy and media localization also live in `site/local-cms-range.mjs`;
preserve the binary CMS files and their byte offsets.

`src/` retains the editable TypeScript/React authoring layer, typed routes,
shared runtime adapter and component mounting API. It runs on every route in
development and production, using the existing React instance. The component
in `LocalAddition.tsx` returns nothing until `content.enabled` is set in
`src/content.ts`. Add components through `routeAdditions` in `src/index.tsx`;
they mount outside the existing `#main` root. The original Framer TSX sources
were not supplied; the retained emitted modules implement the existing design.

`npm run typecheck` checks the authoring sources. `dist/` and `node_modules/`
are generated and ignored. No reference captures, migration stages, Python
builders or verification dumps are needed. The site has no submission backend;
the local runtime guard keeps data reads local and disables service calls.
