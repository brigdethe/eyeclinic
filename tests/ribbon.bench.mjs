// Geometry CPU only: no browser, DOM, paint, driver or GPU measurement.
import { performance } from 'node:perf_hooks'
import { defaults, taperedPath } from '../src/waves.ts'
import { createRibbon, fillRibbon } from '../src/ribbonGeometry.ts'
const ribbon=createRibbon(),rounds=600
function run(kind) {
 const times=[]
 for(let frame=0;frame<rounds+100;frame++) {
  const start=performance.now()
  for(const line of defaults) {
   if(kind==='svg')taperedPath(line,frame/100,frame/75,390,844,true)
   else fillRibbon(ribbon,line,frame/100,frame/75,390,844,0.5)
  }
  if(frame>=100)times.push(performance.now()-start)
 }
 times.sort((a,b)=>a-b)
 return {renderer:kind,p50:times[Math.floor(rounds*.5)],p95:times[Math.floor(rounds*.95)]}
}
console.log(JSON.stringify({scope:'Six-wave geometry CPU only; Node, no drawing/GPU/DOM',runs:[run('svg'),run('webgl'),run('svg'),run('webgl')]},null,2))
