import { defineConfig } from 'vite';
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { resolve, relative, extname } from 'node:path';

const reactRuntime = '/assets/vendor/framerusercontent.com/sites/1flCWqJx731z3yjObdr2FR/react.Dxe_2v0O.mjs';
const script = src => `<script type="module" src="${src}"></script>`;
const withAuthoring = (html, src) => html.replace('</body>', `${script(src)}</body>`);

// Serve the original documents directly: Vite must not rebundle the existing
// Framer modules or rewrite the SSR markup. Keep extensionless routes and 404s.
function pages(directory, entry) {
  const root = resolve(directory);
  return (req, res, next) => {
    if (!['GET', 'HEAD'].includes(req.method)) return next();
    let pathname;
    try { pathname = decodeURIComponent(new URL(req.url, 'http://localhost').pathname); }
    catch { res.statusCode = 400; return res.end(); }
    if (pathname.startsWith('/@') || (extname(pathname) && extname(pathname) !== '.html')) return next();
    const target = resolve(root, `.${pathname}`, pathname.endsWith('.html') ? '' : 'index.html');
    if (relative(root, target).startsWith('..')) { res.statusCode = 403; return res.end(); }
    const found = existsSync(target);
    res.statusCode = !found || /^\/404(?:\/|$)/.test(pathname) ? 404 : 200;
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    const html = readFileSync(found ? target : resolve(root, '404/index.html'), 'utf8');
    res.end(req.method === 'HEAD' ? undefined : entry ? withAuthoring(html, entry) : html);
  };
}

export default defineConfig({
  publicDir: 'site',
  appType: 'mpa',
  // The local runtime deliberately blocks service sockets. Refresh after edits.
  server: { host: '127.0.0.1', hmr: false, preTransformRequests: false },
  preview: { host: '127.0.0.1' },
  optimizeDeps: { noDiscovery: true },
  plugins: [{
    name: 'kountry-pages',
    resolveId(id) {
      if (id === '@morrow/emitted-react') return { id: reactRuntime, external: true };
    },
    configureServer(server) { server.middlewares.use(pages('site', '/src/main.ts')); },
    configurePreviewServer(server) { server.middlewares.use(pages('dist')); },
  }, {
    name: 'kountry-authoring-entry',
    apply: 'build',
    closeBundle() {
      for (const name of readdirSync('dist', { recursive: true })) {
        if (!name.endsWith('.html')) continue;
        const file = resolve('dist', name);
        writeFileSync(file, withAuthoring(readFileSync(file, 'utf8'), '/local-authoring.js'));
      }
    },
  }],
  build: {
    outDir: 'dist', emptyOutDir: true,
    lib: { entry: 'src/main.ts', formats: ['es'], fileName: () => 'local-authoring.js' },
    minify: false,
  },
});
