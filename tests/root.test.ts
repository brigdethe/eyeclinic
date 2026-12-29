import test from 'node:test'
import assert from 'node:assert/strict'
import { build } from 'esbuild'
import { resolve } from 'node:path'
import { createRequire } from 'node:module'

test('normal entry bundles the retained intro, WebGL waves and controls', async () => {
  const result = await build({ entryPoints: ['src/main.tsx'], bundle: true, format: 'esm', resolveExtensions: ['.ts', '.tsx', '.js', '.json'], write: false, outdir: '/tmp/eyeclinic-root-check', metafile: true, plugins: [{ name: 'exact-case', setup(b) { b.onResolve({ filter: /^\.\/(Waves|waves)$/ }, args => ({ path: resolve(args.resolveDir, args.path + (args.path === './Waves' ? '.tsx' : '.ts')) })) } }] })
  const inputs = Object.keys(result.metafile.inputs)
  assert.ok(inputs.includes('src/Waves.tsx'))
  assert.ok(inputs.includes('src/perf.ts'))
  assert.ok(inputs.includes('src/Preloader.tsx'))
  assert.ok(inputs.includes('src/preloader.ts'))
  assert.ok(inputs.includes('src/ribbonRenderer.ts'))
  const javascript = result.outputFiles.find(file => file.path.endsWith('.js'))!.text
  assert.ok(!javascript.includes('wave-reveal'))
  assert.ok(!javascript.includes('linear-gradient(to top right'))
})

test('default and explicit SVG mount mutually exclusive markup, with opt-in readout only', async () => {
  const result = await build({
    stdin: { contents: `
      import {createElement} from 'react';
      import {renderToStaticMarkup} from 'react-dom/server';
      import {Waves} from './src/Waves.tsx';
      import {defaults} from './src/waves.ts';
      import {PerfReadout} from './src/PerfReadout.tsx';
      import {perfEnabled} from './src/perf.ts';
      export const markup=(externalBarrier=false)=>renderToStaticMarkup(createElement('div',null,
        createElement(Waves,{lines:defaults,paused:true,externalBarrier}),perfEnabled?createElement(PerfReadout):null));
    `, resolveDir: process.cwd() },
    bundle: true, platform: 'node', format: 'cjs', packages: 'external', jsx: 'automatic', write: false,
    define: { 'import.meta.url': '"test://renderer"' },
  })
  const original = Object.getOwnPropertyDescriptor(globalThis, 'window')
  try {
    for (const search of ['', '?renderer=svg', '?perf=1', '?renderer=svg&perf=1']) {
      Object.defineProperty(globalThis, 'window', { configurable: true, value: { location: { search }, matchMedia: () => ({ matches: true }) } })
      const module = { exports: {} as { markup?: (externalBarrier?: boolean) => string } }
      new Function('require','module','exports', result.outputFiles[0].text)(createRequire(import.meta.url), module, module.exports)
      const html = module.exports.markup!()
      assert.equal(html.includes('<canvas'), !search.includes('renderer=svg'))
      assert.equal(html.includes('<svg'), search.includes('renderer=svg'))
      assert.equal((html.match(/<use /g) || []).length, search.includes('renderer=svg') ? 24 : 0)
      if(search.includes('renderer=svg')) {
        assert.ok(html.includes('<line '))
        assert.ok(!module.exports.markup!(true).includes('<line '))
      }
      assert.equal(html.includes('perf-readout'), search.includes('perf=1'))
    }
  } finally {
    if (original) Object.defineProperty(globalThis, 'window', original)
    else Reflect.deleteProperty(globalThis, 'window')
  }
})


test('root intro initially contains only the approved mark; bypass mounts only waves', async () => {
  const result = await build({
    stdin: { contents: `
      import {createElement} from 'react';
      import {renderToStaticMarkup} from 'react-dom/server';
      import {Preloader} from './src/Preloader.tsx';
      import {Waves} from './src/Waves.tsx';
      import {defaults} from './src/waves.ts';
      export const markup=skip=>renderToStaticMarkup(createElement(Preloader,{skip},
        revealElapsed=>createElement(Waves,{lines:defaults,paused:true,revealElapsed})));
    `, resolveDir: process.cwd() },
    bundle: true, platform: 'node', format: 'cjs', packages: 'external', jsx: 'automatic', write: false,
    define: { 'import.meta.url': '"test://intro"' },
  })
  const original = Object.getOwnPropertyDescriptor(globalThis, 'window')
  try {
    Object.defineProperty(globalThis, 'window', { configurable: true, value: { location: { search: '' }, matchMedia: () => ({ matches: false }) } })
    const module = { exports: {} as { markup?: (skip: boolean) => string } }
    new Function('require','module','exports', result.outputFiles[0].text)(createRequire(import.meta.url), module, module.exports)
    const intro = module.exports.markup!(false), bypass = module.exports.markup!(true)
    assert.equal((intro.match(/<path /g) || []).length, 2)
    assert.equal((intro.match(/<circle /g) || []).length, 3)
    assert.ok(intro.includes('intro-comet-cyan') && intro.includes('intro-comet-green'))
    assert.ok(intro.includes('cx="166" cy="159" r="82" fill="#33B1CA"'))
    assert.ok(intro.includes('cx="166" cy="159" r="45" fill="#000000"'))
    assert.ok(intro.includes('cx="136" cy="132" r="14" fill="#FFFFFF"'))
    assert.ok(intro.includes('fill="#77A341"'))
    assert.ok(!/<(?:text|image|mask|filter|linearGradient|radialGradient)\b/.test(intro))
    assert.ok(!intro.includes('stroke-dash'))
    assert.ok(intro.includes('intro-mark') && intro.includes('viewBox="0 0 480 480"'))
    assert.ok(!intro.includes('<canvas') && !intro.includes('<mask') && !intro.includes('<filter'))
    assert.ok(bypass.includes('<canvas') && !bypass.includes('<svg'))
    assert.ok(!bypass.includes('intro-mark') && !bypass.includes('wave-reveal'))
  } finally {
    if (original) Object.defineProperty(globalThis, 'window', original)
    else Reflect.deleteProperty(globalThis, 'window')
  }
})
