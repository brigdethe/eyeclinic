// Actual React/DOM effects with a mock GPU; excludes raster/composite costs.
// Uses an existing LinkeDOM only. No installation, network or new dependencies.
// DOM_MODULE=/absolute/linkedom/esm/index.js node tests/perf-effects.mjs
import assert from 'node:assert/strict'
import { build } from 'esbuild'
import { resolve } from 'node:path'
import { createRequire } from 'node:module'
import { mkdtemp } from 'node:fs/promises'
import { tmpdir } from 'node:os'
const require = createRequire(import.meta.url)
if (!process.env.DOM_MODULE) throw Error('Set DOM_MODULE to an existing LinkeDOM module; this script installs nothing.')
const { parseHTML } = await import(process.env.DOM_MODULE)
const { window, document } = parseHTML('<html><body><div id="root"></div></body></html>')
let now=0, next=0, maxPending=0, draws=0, reveal=1
const queue=new Map()
const noop=()=>{}
const gl=new Proxy({
  NO_ERROR:0,MAX_RENDERBUFFER_SIZE:1,
  createShader:()=>({}),createProgram:()=>({}),createBuffer:()=>({}),
  getShaderParameter:()=>true,getProgramParameter:()=>true,
  getAttribLocation:()=>0,getUniformLocation:(_,name)=>name,
  getParameter:()=>4096,isContextLost:()=>false,getError:()=>0,
  uniform1f:(name,value)=>{if(name==='u_reveal')reveal=value},
  drawArrays:()=>draws++,
},{get:(target,key)=>key in target?target[key]:typeof key==='string'&&/^[A-Z_]+$/.test(key)?1:noop})
Object.assign(globalThis,{window,document,IS_REACT_ACT_ENVIRONMENT:true,
 ResizeObserver:class {observe(){} disconnect(){}},
 requestAnimationFrame:fn=>{queue.set(++next,fn);maxPending=Math.max(maxPending,queue.size);return next},
 cancelAnimationFrame:id=>queue.delete(id)})
Object.defineProperty(globalThis,'performance',{value:{now:()=>now},configurable:true})
Object.defineProperty(document,'hidden',{value:false,writable:true})
window.location={search:''}
window.devicePixelRatio=3
window.matchMedia=()=>({matches:false,addEventListener(){},removeEventListener(){}})
window.HTMLElement.prototype.getBoundingClientRect=window.SVGElement.prototype.getBoundingClientRect=()=>({width:390,height:844})
window.HTMLElement.prototype.getContext=()=>gl
const dir=resolve(process.argv[2]||'src'), out=await mkdtemp(resolve(tmpdir(),'eye-effects-'))
await build({stdin:{contents:`export {createElement,StrictMode,act} from 'react';export {createRoot} from 'react-dom/client';export {Preloader} from '${dir}/Preloader.tsx';export {Waves} from '${dir}/Waves.tsx';export {defaults} from '${dir}/waves.ts'`,resolveDir:process.cwd()},plugins:[{name:'react-resolution',setup(b){b.onResolve({filter:/^react(?:-dom)?(?:\/.*)?$/},a=>({path:require.resolve(a.path)}))}}],jsx:'automatic',bundle:true,platform:'node',format:'esm',outfile:out+'/bundle.mjs'})
const {createElement:h,StrictMode,act,createRoot,Preloader,Waves,defaults}=await import(out+'/bundle.mjs')
const results=[]
for(const [stage,dt] of [['intro',1000/60],['intro',100],['intro',200],['skip',1000/60],['reduced',1000/60]]){
 now=0;maxPending=0;draws=0;queue.clear()
 const root=createRoot(document.getElementById('root'))
 const render=(paused=stage==='reduced',lines=defaults)=>root.render(h(StrictMode,null,
   h(Preloader,{skip:stage!=='intro'},(revealElapsed,externalBarrier)=>h(Waves,{lines,paused,revealElapsed,externalBarrier}))))
 await act(async()=>render())
 const step=async delta=>{now+=delta;await act(async()=>{const batch=[...queue.values()];queue.clear();batch.forEach(fn=>fn(now))});assert.ok(queue.size<=1);assert.ok(maxPending<=1,'no concurrent intro/wave loops')}
 await step(0)
 let mountedAt=null,completeAt=null
 for(let i=0;i<Math.ceil(4500/dt);i++){
   await step(dt)
   assert.equal(document.querySelectorAll('mask,filter,.intro,.wave-reveal').length,0)
   if(now<2360 && stage==='intro') assert.equal(document.querySelectorAll('canvas').length,0)
   if(document.querySelector('canvas') && mountedAt===null) mountedAt=now
   if(document.querySelector('canvas') && reveal===1 && completeAt===null) completeAt=now
 }
 assert.equal(document.querySelectorAll('.intro-mark').length,stage==='intro'?1:0)
 assert.equal(document.querySelectorAll('.intro,.wave-reveal').length,0)
 assert.equal(document.querySelectorAll('canvas').length,1)
 if(stage==='intro'){
   assert.ok(mountedAt>=2360 && mountedAt<=2360+dt+1e-6)
   assert.ok(completeAt>=2860-1e-6 && completeAt<=2860+dt+1e-6)
 }
 if(stage==='reduced') assert.equal(queue.size,0)
 await act(async()=>render(true))
 assert.equal(queue.size,0)
 const frozen=draws;await step(500);assert.equal(draws,frozen)
 await act(async()=>render(true,defaults.map((line,i)=>i?line:{...line,amplitude:180})))
 assert.ok(draws>frozen,'paused edits redraw')
 await act(async()=>root.unmount())
 assert.equal(queue.size,0)
 results.push({stage,callbackMs:dt,mountedAt,completeAt,maxPending,draws})
}
console.log(JSON.stringify({measurement:'React effects + mock GPU; no paint/GPU timing',results},null,2))
