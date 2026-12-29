// Existing Playwright/browser only; no dependency installation.
import test, { before, after } from 'node:test'
import assert from 'node:assert/strict'
import { mkdir } from 'node:fs/promises'
const engines = await import(process.env.PLAYWRIGHT_MODULE || 'playwright')
const engine = process.env.BROWSER_ENGINE || 'chromium'
const base = process.env.TEST_URL || 'http://127.0.0.1:3000/'
let browser
before(async () => {
  await mkdir('/tmp/eyeclinic-qa', { recursive: true })
  browser = await engines[engine].launch(engine === 'chromium' ? { args: ['--no-sandbox'] } : {})
})
after(async () => browser?.close())
async function open(viewport, query = '', reducedMotion = 'no-preference') {
  const page = await browser.newPage({ viewport, reducedMotion })
  const errors = []
  page.on('pageerror', error => errors.push(error.message))
  await page.addInitScript(() => {
    const request = window.requestAnimationFrame.bind(window), cancel = window.cancelAnimationFrame.bind(window)
    const pending = new Set()
    window.rafProbe = { max: 0, pending }
    window.requestAnimationFrame = callback => {
      const id = request(time => { pending.delete(id); callback(time) })
      pending.add(id); window.rafProbe.max = Math.max(window.rafProbe.max, pending.size)
      return id
    }
    window.cancelAnimationFrame = id => { pending.delete(id); cancel(id) }
  })
  const time = new Date('2026-12-28T00:00:00Z')
  await page.clock.install({ time }); await page.clock.pauseAt(time)
  const url = new URL(base); url.search = query
  assert.equal((await page.goto(url.href)).status(), 200)
  assert.match(await page.title(), /Eyeclinic/)
  assert.equal(await page.locator('vite-error-overlay').count(), 0)
  return { page, errors }
}
async function clean(page, persistent = false, svg = false) {
  assert.equal(await page.locator('.intro-mark').count(),persistent?1:0)
  if(persistent) {
    assert.equal(await page.locator('.intro-mark').getAttribute('data-phase'),'barrier')
    assert.equal(await page.locator('.intro-comet-cyan path').getAttribute('opacity'),'0')
    assert.equal(await page.locator('.intro-comet-green path').getAttribute('fill'),'rgb(0, 0, 0)')
    assert.equal(await page.locator('.intro-comet-green path').getAttribute('opacity'),'0.22')
  }
  assert.equal(await page.locator('.preview > canvas').count(),svg?0:1)
  assert.ok(await page.evaluate(()=>window.rafProbe.max<=1))
}
for(const [name,viewport] of Object.entries({phone:{width:390,height:844},desktop:{width:1440,height:900}})) {
 test(`${name}: still eye, cyan joins stationary green, single sweep and persistent centered barrier`,async()=>{
  const {page,errors}=await open(viewport)
  const cyan=page.locator('.intro-comet-cyan path'),green=page.locator('.intro-comet-green path')
  const handles=await green.elementHandle()
  const rest=await cyan.getAttribute('d')
  await page.clock.runFor(999)
  assert.equal(await cyan.getAttribute('d'),rest)
  assert.equal(await page.locator('canvas').count(),0)
  await page.screenshot({path:`/tmp/eyeclinic-qa/${name}-rest.png`})
  await page.clock.runFor(33)
  const stationary=await green.getAttribute('d')
  await page.clock.runFor(200)
  assert.equal(await green.getAttribute('d'),stationary)
  assert.notEqual(await cyan.getAttribute('d'),rest)
  await page.screenshot({path:`/tmp/eyeclinic-qa/${name}-combine.png`})
  await page.clock.runFor(300)
  assert.equal(await cyan.getAttribute('opacity'),'0')
  assert.equal(await green.getAttribute('fill'),'rgb(119, 163, 65)')
  await page.screenshot({path:`/tmp/eyeclinic-qa/${name}-single-comet.png`})
  await page.clock.runFor(600)
  assert.equal(await page.locator('canvas').count(),0)
  await page.screenshot({path:`/tmp/eyeclinic-qa/${name}-flatten.png`})
  await page.clock.runFor(250)
  await clean(page,true)
  assert.ok(await handles.evaluate(node=>node.isConnected),'same path survives handoff')
  const end=await green.getAttribute('d')
  await page.clock.runFor(550)
  await clean(page,true)
  assert.equal(await green.getAttribute('d'),end,'barrier stays static during reveal')
  assert.equal(await page.locator('canvas').getAttribute('data-reveal'),'done')
  await page.screenshot({path:`/tmp/eyeclinic-qa/${name}-waves.png`})
  await page.setViewportSize({width:844,height:390})
  await page.clock.runFor(32)
  assert.notEqual(await green.getAttribute('d'),end,'persistent barrier responds to resize')
  assert.deepEqual(errors,[]);await page.close()
 })
}
test('bypasses and reduced motion mount centered renderer directly',async()=>{
 for(const [query,reduced] of [['intro=0',false],['controls=1',false],['',true],['perf=1&isolate=waves',false]]) {
  const {page,errors}=await open({width:390,height:844},query,reduced?'reduce':'no-preference')
  await clean(page)
  assert.deepEqual(errors,[]);await page.close()
 }
})
test('SVG handoff retains one barrier; reduced motion permanently cancels active morph',async()=>{
 const {page,errors}=await open({width:390,height:844},'renderer=svg')
 await page.clock.runFor(2400);await clean(page,true,true)
 assert.equal(await page.locator('.preview > svg:not(.intro-mark) line').count(),0)
 await page.clock.runFor(500)
 await page.reload();await page.clock.runFor(1200)
 await page.emulateMedia({reducedMotion:'reduce'});await page.clock.runFor(32)
 assert.equal(await page.locator('.intro-mark').count(),0)
 assert.equal(await page.locator('.preview > svg line').count(),1)
 await page.emulateMedia({reducedMotion:'no-preference'});await page.clock.runFor(500)
 assert.equal(await page.locator('.intro-mark').count(),0)
 assert.deepEqual(errors,[]);await page.close()
})
