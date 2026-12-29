// Optional, existing Playwright only. No installs or external service.
// PLAYWRIGHT_MODULE=/absolute/playwright/index.mjs node tests/perf.browser.mjs
import { mkdir, writeFile } from 'node:fs/promises'
const engine = process.env.BROWSER_ENGINE || 'chromium'
const engines = await import(process.env.PLAYWRIGHT_MODULE || 'playwright')
const browser = await engines[engine].launch(engine==='chromium'?{args:['--no-sandbox']}:{})
const output = process.env.PERF_OUTPUT || '/tmp/eyeclinic-browser-perf'
await mkdir(output,{recursive:true})
try {
 for (const isolate of ['all','mark','waves','static','no-filters']) {
  const page = await browser.newPage({viewport:{width:390,height:844},deviceScaleFactor:3,isMobile:true,hasTouch:true})
  const events=[], errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  const cdp=engine==='chromium'?await page.context().newCDPSession(page):null
  if(cdp){
   await cdp.send('Emulation.setCPUThrottlingRate',{rate:Number(process.env.CPU_SLOWDOWN || 4)})
   cdp.on('Tracing.dataCollected',e=>events.push(...e.value))
   await cdp.send('Tracing.start',{categories:'devtools.timeline,disabled-by-default-devtools.timeline,disabled-by-default-devtools.timeline.frame',transferMode:'ReportEvents'})
  }
  await page.goto((process.env.TEST_URL||'http://127.0.0.1:3000')+'?perf=1&isolate='+isolate,{waitUntil:'networkidle'})
  await page.waitForTimeout(250)
  await page.screenshot({path:`${output}/${isolate}-early.png`})
  await page.waitForTimeout(2400)
  await page.screenshot({path:`${output}/${isolate}-transition.png`})
  await page.waitForTimeout(4200)
  const report=await page.evaluate(()=>window.eyePerf.report())
  await page.screenshot({path:`${output}/${isolate}-sustained.png`})
  if(cdp){
   const done=new Promise(resolve=>cdp.once('Tracing.tracingComplete',resolve))
   await cdp.send('Tracing.end'); await done
  }
  const paint={}
  for(const e of events)if(e.ph==='X'&&['Paint','RasterTask','CompositeLayers','UpdateLayerTree','PrePaint'].includes(e.name)){
   const s=paint[e.name]??={count:0,totalMs:0,maxMs:0};s.count++;s.totalMs+=(e.dur||0)/1000;s.maxMs=Math.max(s.maxMs,(e.dur||0)/1000)
  }
  await writeFile(`${output}/${isolate}.json`,JSON.stringify({engine,cpuSlowdown:cdp?Number(process.env.CPU_SLOWDOWN||4):null,report,paint:cdp?paint:null,errors,notes:'Trace task durations can overlap; do not sum as wall time. rAF gaps do not prove presented-frame or GPU duration.'},null,2))
  await writeFile(`${output}/${isolate}-trace.json`,JSON.stringify({traceEvents:events}))
  await page.close()
 }
} finally { await browser.close() }
