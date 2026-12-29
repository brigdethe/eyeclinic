// Optional REAL rendering regression. Uses an existing Playwright + browser only.
// PLAYWRIGHT_MODULE=/existing/playwright/index.mjs BROWSER_ENGINE=webkit node --test tests/root.browser.mjs
import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdir } from 'node:fs/promises'
const engines=await import(process.env.PLAYWRIGHT_MODULE||'playwright')
const engine=process.env.BROWSER_ENGINE||'chromium'
const base=process.env.TEST_URL||'http://127.0.0.1:3000/'
const output=process.env.PERF_OUTPUT||'/tmp/eyeclinic-renderers'
const url=query=>{const value=new URL(base);value.search=query;return value.href}

test('wave renderer A/B, controls, fallback and reduced motion',async()=>{
 const browser=await engines[engine].launch(engine==='chromium'?{args:['--no-sandbox']}: {})
 try {
  await mkdir(output,{recursive:true})
  const page=await browser.newPage({viewport:{width:390,height:844},deviceScaleFactor:3,reducedMotion:'reduce'})
  const errors=[],requests=[]
  page.on('pageerror',e=>errors.push(String(e)))
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
  page.on('request',r=>requests.push(r.url()))
  await page.goto(url('intro=0&controls=1&perf=1'))
  await page.waitForSelector('canvas[data-renderer="webgl"]')
  assert.match(await page.title(),/Eyeclinic/)
  assert.equal(await page.locator('.intro,.intro-mark,.wave-reveal,vite-error-overlay').count(),0)
  assert.equal(await page.locator('.preview > svg').count(),0)
  assert.equal(await page.locator('mask,filter').count(),0)
  assert.equal(await page.locator('.preview canvas').evaluate(c=>c.width*c.height),780*1688)
  // Browser composited screenshot; reading a non-preserved GL backbuffer after
  // presentation can be blank. Mask the changing diagnostics/controls only.
  const image=()=>page.locator('.preview').screenshot({mask:[page.locator('section'),page.locator('.perf-readout')]})
  const first=await image();await page.waitForTimeout(200);assert.deepEqual(await image(),first)
  await page.getByRole('button',{name:'Wave controls'}).click()
  const amplitude=page.getByRole('slider',{name:'Amplitude',exact:true})
  await amplitude.focus();await amplitude.press('ArrowRight')
  await page.getByRole('button',{name:'Wave controls'}).click()
  assert.notDeepEqual(await image(),first)
  await page.getByRole('button',{name:'Reset all lines'}).click()
  await page.waitForTimeout(1100)
  assert.match(await page.locator('.perf-readout').textContent(),/webgl.*paused/s)
  await page.screenshot({path:output+'/webgl-mobile.png'})
  await page.setViewportSize({width:1440,height:900})
  await page.waitForTimeout(100)
  assert.ok(await page.locator('canvas').evaluate(c=>c.width*c.height<=2_000_000))
  await page.screenshot({path:output+'/webgl-desktop.png'})
  await page.setViewportSize({width:390,height:844})
  await page.getByRole('button',{name:'Play',exact:true}).click()
  await page.waitForTimeout(1100)
  assert.ok(await page.evaluate(()=>window.eyePerf.report().stages.waves.frames>1))
  await page.getByRole('button',{name:'Pause',exact:true}).click()
  assert.equal(await page.locator('.preview > svg').count(),0)
  const actualLoss=await page.locator('canvas').evaluate(c=>{
    const extension=c.getContext('webgl').getExtension('WEBGL_lose_context')
    if(extension){extension.loseContext();return true}
    c.dispatchEvent(new Event('webglcontextlost',{cancelable:true}));return false
  })
  await page.waitForSelector('.preview > svg[data-renderer="svg"]')
  assert.equal(await page.locator('canvas').count(),0)
  assert.match(await page.locator('.preview > svg').getAttribute('data-renderer-reason'),/context lost/)
  assert.equal(await page.locator('.preview > svg use').count(),24)
  console.log({contextLossExtensionExercised:actualLoss})
  await page.goto(url('intro=0&renderer=svg&controls=1&perf=1'))
  await page.waitForSelector('.preview > svg')
  assert.equal(await page.locator('canvas').count(),0)
  const geometry=()=>page.locator('defs > path').evaluateAll(paths=>paths.map(p=>p.getAttribute('d')))
  const svg=await geometry();await page.waitForTimeout(200);assert.deepEqual(await geometry(),svg)
  await page.waitForTimeout(1100)
  await page.screenshot({path:output+'/svg-mobile.png'})
  await page.setViewportSize({width:1440,height:900})
  await page.screenshot({path:output+'/svg-desktop.png'})
  await page.setViewportSize({width:390,height:844})
  await page.addInitScript(()=>{
    const get=HTMLCanvasElement.prototype.getContext
    HTMLCanvasElement.prototype.getContext=function(kind,...args){return kind==='webgl'?null:get.call(this,kind,...args)}
  })
  await page.goto(url('intro=0&perf=1'))
  await page.waitForSelector('.preview > svg')
  assert.match(await page.locator('.preview > svg').getAttribute('data-renderer-reason'),/unavailable/)
  assert.equal(await page.locator('canvas').count(),0)
  await page.goto(url(''))
  assert.equal(await page.locator('.perf-readout').count(),0)
  assert.ok(!await page.evaluate(()=>Boolean(window.eyePerf)))
  assert.deepEqual(errors,[])
 } finally {await browser.close()}
})
