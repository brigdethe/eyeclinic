import test from 'node:test'
import assert from 'node:assert/strict'
import { experimentFrame, eyeGeometry, trackingTarget, mountEyeExperiment, rayGeometry, eyeScale } from '../src/eyeExperiment.ts'

test('independent eye grows a line, opens the same lids, reveals iris then staggered rays and blinks', () => {
 assert.equal(experimentFrame(0).growth,0)
 assert.equal(experimentFrame(450).growth,.5)
 assert.equal(experimentFrame(700).growth,1)
 assert.equal(experimentFrame(700).opening,0)
 assert.equal(eyeGeometry(1,0).halfHeight,0)
 assert.equal(eyeGeometry(1,1).halfWidth*2,84)
 assert.ok(experimentFrame(1100).opening>0 && experimentFrame(1100).opening<1)
 assert.ok(experimentFrame(1100).iris>0)
 assert.equal(experimentFrame(1410).opening,1)
 assert.ok(experimentFrame(1600).rays[0]>experimentFrame(1600).rays[1])
 assert.equal(experimentFrame(1600).rays[3],0)
 assert.deepEqual(experimentFrame(2200).rays,[1,1,1,1,1])
 assert.equal(experimentFrame(2400).opening,0)
 assert.equal(experimentFrame(2700).opening,1)
 for(const t of [0,1100,2400]) assert.equal(experimentFrame(t,true).opening,1)
})

test('tracking is bounded on portrait/desktop and preserves comfortable pupil movement',()=>{
 for(const [w,h] of [[320,568],[390,844],[1440,900]]) {
  assert.deepEqual(trackingTarget(w/2,h/2,w,h),{x:0,y:0})
  for(const [x,y] of [[0,0],[w,h],[w*10,-h*10]]) {
   const gaze=trackingTarget(x,y,w,h)
   assert.ok(Math.abs(gaze.x)<=3.1 && Math.abs(gaze.y)<=2.2)
   const geo=eyeGeometry(1,1)
   assert.ok(Math.hypot(gaze.x,gaze.y)+geo.pupilRadius<geo.irisRadius)
  }
 }
})

test('canvas lifecycle uses one RAF, DPR backing, clip, active-time pause, static reduced motion and cleanup',()=>{
 const original=Object.getOwnPropertyDescriptors(globalThis)
 const pending=new Map<number,FrameRequestCallback>(), listeners=new Map<string,Function>()
 const media={matches:false,addEventListener:(_:string,fn:Function)=>listeners.set('media',fn),removeEventListener:()=>listeners.delete('media')}
 let next=0,now=0,hidden=false,disconnected=false,clips=0,curves=0
 const ellipses:number[][]=[],scales:number[][]=[],arcs:number[][]=[]
 const ctx=new Proxy({},{get:(_,key)=>(...args:number[])=>{
  if(key==='clip')clips++
  if(key==='ellipse')ellipses.push(args)
  if(key==='scale')scales.push(args)
  if(key==='quadraticCurveTo')curves++
  if(key==='arc')arcs.push(args)
 },set:()=>true})
 const canvas={width:0,height:0,getContext:()=>ctx,getBoundingClientRect:()=>({width:140,height:122.5})}
 const listen=(key:string,fn:Function)=>listeners.set(key,fn),remove=(key:string)=>listeners.delete(key)
 Object.defineProperties(globalThis,{
  window:{configurable:true,value:{devicePixelRatio:3,innerWidth:390,innerHeight:844,matchMedia:()=>media,addEventListener:listen,removeEventListener:remove}},
  document:{configurable:true,value:{get hidden(){return hidden},addEventListener:listen,removeEventListener:remove}},
  ResizeObserver:{configurable:true,value:class{observe(){} disconnect(){disconnected=true}}},
  requestAnimationFrame:{configurable:true,value:(fn:FrameRequestCallback)=>{pending.set(++next,fn);return next}},
  cancelAnimationFrame:{configurable:true,value:(id:number)=>pending.delete(id)},
 })
 try {
  const stop=mountEyeExperiment(canvas as unknown as HTMLCanvasElement)
  const step=(dt:number)=>{now+=dt;const callbacks=[...pending.values()];pending.clear();callbacks.forEach(fn=>fn(now));assert.ok(pending.size<=1)}
  assert.equal(canvas.width,420);assert.equal(canvas.height,368)
  step(0);step(1100);assert.ok(clips>0)
  hidden=true;listeners.get('visibilitychange')!();assert.equal(pending.size,0)
  step(5000);hidden=false;listeners.get('visibilitychange')!();step(0)
  media.matches=true;listeners.get('media')!();assert.equal(pending.size,0)
  assert.deepEqual(ellipses.at(-1),[0,0,42,42,0,0,Math.PI*2])
  assert.ok(curves>=10,'renderer fills five curved tapered lashes')
  assert.ok(arcs.every(args=>args[2]===19 || args[2]===11.5),'only iris and pupil are drawn; no dot below the glyph')
  assert.ok(ellipses.some(args=>args[3]>0 && args[3]<42),'animated lids flatten before fully opening')
  assert.ok(scales.length>0 && scales.every(([x,y])=>x===y),'renderer scales uniformly on mobile')
  listeners.get('pointermove')!({clientX:0,clientY:0});assert.equal(pending.size,0)
  media.matches=false;listeners.get('media')!();assert.equal(pending.size,1)
  stop();stop();assert.equal(pending.size,0);assert.equal(listeners.size,0);assert.ok(disconnected)
 }finally{
  for(const key of ['window','document','ResizeObserver','requestAnimationFrame','cancelAnimationFrame']){
   if(original[key])Object.defineProperty(globalThis,key,original[key]);else Reflect.deleteProperty(globalThis,key)
  }
 }
})

test('fully open eye has equal radii, a legible inline stroke and restrained lashes',()=>{
 const geo=eyeGeometry(1,1)
 assert.equal(geo.halfWidth*2,84)
 assert.equal(geo.halfHeight,geo.halfWidth)
 assert.equal(geo.halfHeight*2,84)
 assert.equal(geo.irisRadius*2,38);assert.equal(geo.pupilRadius*2,23)
 assert.equal(geo.strokeWidth,3.2)
 assert.deepEqual(geo.rayLengths,[12,11,11,8,8])
 assert.ok(42+geo.strokeWidth/2+Math.max(...geo.rayLengths)<70,'lashes fit canvas without clipping')
})

test('first full blink follows opening by about 900ms, repeats naturally with stable rays',()=>{
 assert.equal(experimentFrame(1410).opening,1)
 assert.equal(experimentFrame(2300).opening,1)
 assert.equal(experimentFrame(2400).opening,0)
 assert.equal(experimentFrame(2700).opening,1)
 assert.equal(experimentFrame(5400).opening,0)
 assert.deepEqual(experimentFrame(2400).rays,experimentFrame(2700).rays)
})

test('paired curved lashes mirror each other and taper from a substantial root to one tip',()=>{
 const geo=eyeGeometry(1,1)
 for(const [left,right,angle] of [[1,2,.42],[3,4,.82]]) {
  const a=rayGeometry(left),b=rayGeometry(right)
  assert.ok(Math.abs(a.start.x+b.start.x)<1e-10)
  assert.ok(Math.abs(a.end.x+b.end.x)<1e-10)
  assert.equal(a.start.y,b.start.y)
  assert.ok(Math.abs(b.start.x-42*Math.sin(angle))<1e-10)
  assert.ok(Math.abs(a.controlLeft.x+b.controlRight.x)<1e-10)
  assert.equal(a.controlLeft.y,b.controlRight.y)
 }
 for(let i=0;i<5;i++) {
  const ray=rayGeometry(i)
  assert.ok(Math.hypot(ray.left.x-ray.right.x,ray.left.y-ray.right.y)>geo.strokeWidth)
  assert.ok(ray.end.y<ray.start.y)
  assert.ok(Math.hypot(ray.end.x-ray.start.x,ray.end.y-ray.start.y)<geo.rayLengths[i]*1.1)
  const cross=ray.start.x*(ray.end.y-ray.start.y)-ray.start.y*(ray.end.x-ray.start.x)
  assert.notEqual(cross,0,'tips sweep away from a straight radial stick')
 }
 assert.equal(rayGeometry(0).start.x,0)
 assert.ok(rayGeometry(0).end.x>0,'central lash has a subtle curl')
})


test('curved lashes attach to the lid throughout reveal and blink and stay within the glyph canvas',()=>{
 for(const growth of [.25,1]) for(const opening of [0,.1,.5,1]) for(const progress of [.1,.5,1]) {
  const geo=eyeGeometry(growth,opening)
  for(let i=0;i<5;i++) {
   const {start,...points}=rayGeometry(i,progress,growth,opening)
   if(opening===0) assert.ok(start.y===0)
   else assert.ok(Math.abs((start.x/geo.halfWidth)**2+(start.y/geo.halfHeight)**2-1)<1e-12)
   for(const point of Object.values(points)) {
    assert.ok(Math.abs(point.x)+geo.strokeWidth/2<80)
    assert.ok(Math.abs(point.y)+geo.strokeWidth/2<70)
   }
  }
 }
})

test('uniform desktop and mobile scaling preserves equal rendered radii even in a mismatched box',()=>{
 for(const [width,height] of [[160,140],[140,122.5],[80,70],[140,140],[320,100]]) {
  const scale=eyeScale(width,height),geo=eyeGeometry(1,1)
  assert.equal(geo.halfWidth*scale,geo.halfHeight*scale)
  assert.ok(160*scale<=width && 140*scale<=height)
 }
 for(const opening of [0,.25,.5,.75,1]) {
  const geo=eyeGeometry(1,opening)
  assert.equal(geo.halfWidth,42)
  assert.equal(geo.halfHeight,42*opening)
 }
})
