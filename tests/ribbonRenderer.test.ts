import test from 'node:test'
import assert from 'node:assert/strict'
import { startRibbonRenderer } from '../src/ribbonRenderer.ts'
import { requestedRenderer } from '../src/rendererPolicy.ts'
import { advance, defaults, focusPlane } from '../src/waves.ts'
import { frameStats } from '../src/perf.ts'

function environment() {
  const originals=Object.getOwnPropertyDescriptors(globalThis)
  let now=0,next=0,hidden=false,draws=0,uploads=0,allocations=0,deletes=0,disconnects=0
  let available=true,compile=true,link=true,error=0,lost=false,maxSize=4096
  const queue=new Map<number,FrameRequestCallback>(), events=new Map<string,Set<(event:Event)=>void>>()
  const listen=(type:string,fn:(event:Event)=>void)=>{if(!events.has(type))events.set(type,new Set());events.get(type)!.add(fn)}
  const unlisten=(type:string,fn:(event:Event)=>void)=>events.get(type)?.delete(fn)
  const noop=()=>{}
  const uniforms = new Map<string, number>()
  const vectors=new Map<string,number[]>()
  const gl={
    VERTEX_SHADER:1,FRAGMENT_SHADER:2,COMPILE_STATUS:3,LINK_STATUS:4,ARRAY_BUFFER:5,DYNAMIC_DRAW:6,FLOAT:7,BLEND:8,ONE:9,ONE_MINUS_SRC_ALPHA:10,COLOR_BUFFER_BIT:11,TRIANGLE_STRIP:12,MAX_RENDERBUFFER_SIZE:13,NO_ERROR:0,
    createShader:()=>({}),shaderSource:noop,compileShader:noop,getShaderParameter:()=>compile,getShaderInfoLog:()=>'',deleteShader:()=>{deletes++},
    createProgram:()=>({}),attachShader:noop,linkProgram:noop,getProgramParameter:()=>link,getProgramInfoLog:()=>'',deleteProgram:()=>{deletes++},
    createBuffer:()=>({}),deleteBuffer:()=>{deletes++},useProgram:noop,bindBuffer:noop,bufferData:()=>{allocations++},getAttribLocation:()=>0,
    enableVertexAttribArray:noop,vertexAttribPointer:noop,getUniformLocation:(_:unknown,name:string)=>name,enable:noop,blendFunc:noop,clearColor:noop,getParameter:()=>maxSize,
    clear:noop,uniform1f:(name:string,value:number)=>uniforms.set(name,value),uniform2f:(name:string,x:number,y:number)=>vectors.set(name,[x,y]),bufferSubData:()=>{uploads++},drawArrays:()=>{draws++},viewport:noop,isContextLost:()=>lost,getError:()=>error,
  }
  const canvas={dataset:{},width:300,height:150,getContext:()=>available?gl:null,getBoundingClientRect:()=>({width:390,height:844}),addEventListener:listen,removeEventListener:unlisten}
  Object.defineProperties(globalThis,{
    window:{configurable:true,value:{devicePixelRatio:3,addEventListener:listen,removeEventListener:unlisten}},
    document:{configurable:true,value:{get hidden(){return hidden},addEventListener:listen,removeEventListener:unlisten}},
    performance:{configurable:true,value:{now:()=>now}},
    requestAnimationFrame:{configurable:true,value:(fn:FrameRequestCallback)=>{queue.set(++next,fn);return next}},
    cancelAnimationFrame:{configurable:true,value:(id:number)=>queue.delete(id)},
    ResizeObserver:{configurable:true,value:class {observe(){} disconnect(){disconnects++}}},
  })
  const event=(type:string)=>{const e=new Event(type,{cancelable:true});events.get(type)?.forEach(fn=>fn(e));return e}
  return {
    uniforms,vectors,
    canvas:canvas as unknown as HTMLCanvasElement,
    stats:()=>({draws,uploads,allocations,deletes,disconnects}),
    step:(ms:number)=>{now+=ms;const batch=[...queue.values()];queue.clear();batch.forEach(fn=>fn(now))},
    queued:()=>queue.size, listeners:()=>[...events.values()].reduce((n,set)=>n+set.size,0),
    visibility:(value:boolean)=>{hidden=value;event('visibilitychange')},
    loss:()=>{lost=true;return event('webglcontextlost')},
    unavailable:()=>{available=false},badShader:()=>{compile=false},badLink:()=>{link=false},badAllocation:()=>{error=1285},setLimit:(size:number)=>{maxSize=size},
    restore:()=>{for(const key of ['window','document','performance','requestAnimationFrame','cancelAnimationFrame','ResizeObserver']){
      if(originals[key])Object.defineProperty(globalThis,key,originals[key]);else Reflect.deleteProperty(globalThis,key)
    }},
  }
}

test('new renderer is default and only explicit renderer=svg selects SVG',()=>{
  for(const search of ['', '?perf=1', '?renderer=webgl', '?renderer=unknown']) assert.equal(requestedRenderer(search),'webgl')
  assert.equal(requestedRenderer('?renderer=svg&perf=1'),'svg')
})

test('GPU renderer delivers every native fractional callback and integrates all visible elapsed time',()=>{
  const env=environment(),states: {travel:number;bend:number}[]=[]
  try {
    const engine=startRibbonRenderer(env.canvas,{lines:defaults,states,paused:false,onFailure:assert.fail})
    assert.deepEqual(env.vectors.get('u_focusOrigin'),focusPlane(390,844,defaults).origin)
    assert.equal(env.uniforms.get('u_opacity'),0.22,'standalone barrier keeps persistent handoff opacity')
    assert.equal(env.uniforms.get('u_crisp'),2,'barrier bypasses wave focus and contrast')
    assert.equal(env.queued(),1);assert.equal(env.canvas.width,780);assert.equal(env.canvas.height,1688)
    const initial=env.stats(),deltas=[1000/120,16.75,200,500]
    for(const delta of deltas) {
      const before=env.stats().draws;env.step(delta)
      assert.equal(env.stats().draws-before,7,'one strip per wave plus barrier on every callback')
    }
    for(let i=0;i<defaults.length;i++) {
      const expected={travel:0,bend:0};advance(expected,defaults[i],deltas.reduce((a,b)=>a+b,0)/1000)
      assert.ok(Math.abs(states[i].travel-expected.travel)<1e-12)
      assert.ok(Math.abs(states[i].bend-expected.bend)<1e-12)
    }
    assert.equal(env.stats().allocations,initial.allocations,'GPU storage reused')
    const frozen=structuredClone(states)
    env.visibility(true);env.step(5000);assert.equal(env.queued(),0);assert.deepEqual(states,frozen)
    env.visibility(false);env.step(500);assert.deepEqual(states,frozen,'hidden time excluded')
    env.step(8.5);assert.notDeepEqual(states,frozen)
    engine.destroy();assert.equal(env.queued(),0);assert.equal(env.listeners(),0);assert.equal(env.stats().disconnects,1)
  } finally {env.restore()}
})

test('pause/reduced-motion path stays static; edits redraw and reversing is continuous',()=>{
  const env=environment(),states: {travel:number;bend:number}[]=[]
  try {
    const engine=startRibbonRenderer(env.canvas,{lines:defaults,states,paused:true,onFailure:assert.fail})
    assert.equal(env.queued(),0)
    engine.setLines(defaults.map((line,i)=>i?line:{...line,amplitude:180}))
    assert.equal(env.queued(),0);assert.equal(env.stats().draws,14)
    engine.setPaused(false);env.step(123.5)
    const before=structuredClone(states)
    const changed=defaults.map((line,i)=>i?line:{...line,direction:-1 as const})
    engine.setLines(changed);assert.deepEqual(states,before,'edit keeps travel/bend')
    env.step(123.5);assert.ok(Math.abs(states[0].travel)<1e-12)
    engine.setPaused(true);const frozen=structuredClone(states);env.step(500);assert.deepEqual(states,frozen)
    engine.destroy();assert.equal(env.listeners(),0)
  } finally {env.restore()}
})

test('context loss cancels GPU immediately before fallback and preserves phase',()=>{
  const env=environment(),states: {travel:number;bend:number}[]=[]
  try {
    let failures=0
    const engine=startRibbonRenderer(env.canvas,{lines:defaults,states,paused:false,onFailure:reason=>{
      failures++;assert.equal(reason,'WebGL context lost');assert.equal(env.queued(),0)
    }})
    env.step(320);const frozen=structuredClone(states),draws=env.stats().draws
    assert.ok(env.loss().defaultPrevented)
    env.loss();assert.equal(failures,1)
    env.step(500);assert.equal(env.stats().draws,draws);assert.deepEqual(states,frozen)
    engine.destroy();assert.equal(env.listeners(),0)
  } finally {env.restore()}
})

test('unavailable WebGL, shader/link errors and allocation errors take fallback without leaking callbacks',()=>{
  for(const mode of ['unavailable','badShader','badLink','badAllocation'] as const) {
    const env=environment()
    try {
      env[mode]()
      let reason=''
      if(mode==='badAllocation') {
        const engine=startRibbonRenderer(env.canvas,{lines:defaults,states:[],paused:false,onFailure:r=>{reason=r}})
        assert.match(reason,/buffer unavailable/);engine.destroy()
      } else {
        assert.throws(()=>startRibbonRenderer(env.canvas,{lines:defaults,states:[],paused:false,onFailure:assert.fail}),/WebGL/)
      }
      assert.equal(env.queued(),0);assert.equal(env.listeners(),0)
      if(mode!=='unavailable')assert.ok(env.stats().deletes>0)
    } finally {env.restore()}
  }
})

test('renderer cleanup supports repeated mount/unmount without duplicate loops',()=>{
  const env=environment()
  try {
    for(let i=0;i<3;i++) {
      const engine=startRibbonRenderer(env.canvas,{lines:defaults,states:[],paused:false,onFailure:assert.fail})
      assert.equal(env.queued(),1);engine.destroy();assert.equal(env.queued(),0);assert.equal(env.listeners(),0)
    }
  } finally {env.restore()}
})

test('readout computes callback FPS, interval/p95 and submission p95 without zero-gap resume bias',()=>{
  const stats=frameStats([0,10,10,10,10,50],[1,2,3,4,5,6])
  assert.equal(stats.frames,6);assert.equal(stats.gapMean,18);assert.equal(stats.gapP50,10);assert.equal(stats.gapP95,10)
  assert.equal(stats.fps,1000/18);assert.equal(stats.jsP95,5)
  assert.deepEqual(frameStats([],[]),{frames:0,fps:0,gapMean:0,gapP50:0,gapP95:0,jsP50:0,jsP95:0,jsMax:0})
})


test('renderer owns reveal on its single loop, carries overshoot, and keeps identical wave speed',()=>{
  const env=environment(),states: {travel:number;bend:number}[]=[]
  try {
    const engine=startRibbonRenderer(env.canvas,{lines:defaults,states,paused:false,revealElapsed:50,onFailure:assert.fail})
    assert.equal(env.queued(),1)
    assert.ok(env.uniforms.get('u_reveal')! > 0)
    env.step(200)
    assert.equal(env.uniforms.get('u_reveal'),0.5)
    env.visibility(true);env.step(5000)
    assert.equal(env.uniforms.get('u_reveal'),0.5)
    env.visibility(false);env.step(100)
    assert.equal(env.uniforms.get('u_reveal'),0.5)
    env.step(250)
    assert.equal(env.uniforms.get('u_reveal'),1)
    assert.equal(env.canvas.dataset.reveal,'done')
    env.step(200)
    const expected={travel:0,bend:0};advance(expected,defaults[0],0.65)
    assert.ok(Math.abs(states[0].travel-expected.travel)<1e-12)
    assert.equal(env.queued(),1)
    engine.setPaused(true);assert.equal(env.queued(),0)
    engine.destroy()
  } finally {env.restore()}
})

test('persistent morph barrier suppresses only the duplicate GPU barrier draw',()=>{
 const env=environment()
 try {
  const engine=startRibbonRenderer(env.canvas,{lines:defaults,states:[],paused:false,externalBarrier:true,onFailure:assert.fail,revealElapsed:0})
  const before=env.stats().draws;env.step(16)
  assert.equal(env.stats().draws-before,6)
  engine.destroy();assert.equal(env.queued(),0)
 }finally{env.restore()}
})
