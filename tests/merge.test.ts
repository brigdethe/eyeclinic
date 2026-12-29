import test from 'node:test'
import assert from 'node:assert/strict'
import { morphFrame, morphStart } from '../src/merge.ts'
import { orbitTrack, BARRIER_WIDTH, COMET_HALF_WIDTH } from '../src/orbitTrack.ts'
import { defaults, focusPlane } from '../src/waves.ts'

test('cyan merges into stationary green, single comet sweeps then becomes exact tangent barrier',()=>{
 for(const [w,h] of [[320,568],[390,844],[844,390],[1440,900]]) {
  const original=morphFrame(w,h,defaults,0,0)
  const approaching=morphFrame(w,h,defaults,.5,0)
  assert.deepEqual(original.points[1],approaching.points[1],'green remains stationary during approach')
  assert.notDeepEqual(original.points[0],approaching.points[0])
  const merged=morphFrame(w,h,defaults,1,0)
  merged.points[0].forEach((p,i)=>p.forEach((v,k)=>assert.ok(Math.abs(v-merged.points[1][i][k])<1e-10)))
  assert.equal(merged.opacities[0],0);assert.equal(merged.opacities[1],1)
  assert.equal(merged.fills[0],'rgb(119, 163, 65)')
  for(let i=0;i<=20;i++) {
   const t=i/20
   for(const frame of [morphFrame(w,h,defaults,t,0),morphFrame(w,h,defaults,1,t)]) {
    for(const shape of frame.points) for(const [x,y] of shape) assert.ok(x>=0&&x<=w&&y>=0&&y<=h)
   }
  }
  const plane=focusPlane(w,h,defaults)
  assert.deepEqual(plane.origin,orbitTrack(w,h).T)
  for(const t of [0,.01,.25,.5,.99,1]) {
   const frame=morphFrame(w,h,defaults,1,1,t)
   for(const shape of frame.points) for(const [x,y] of shape) assert.ok(x>=0&&x<=w&&y>=0&&y<=h)
  }
  const end=morphFrame(w,h,defaults,1,1,1)
  assert.equal(end.fills[1],'rgb(0, 0, 0)');assert.equal(end.opacity,.22)
  assert.equal(end.thickness,BARRIER_WIDTH)
  for(const [index,expected] of [[0,plane.start],[64,plane.end]] as const) {
   const inner=index===0?129:65
   expected.forEach((v,k)=>assert.ok(Math.abs((end.points[1][index][k]+end.points[1][inner][k])/2-v)<1e-10))
  }
  // Every phase boundary is continuous, including the switch from exact
  // static artwork to the sampled outline and the final static barrier.
  for(const [a,b] of [
    [[0,0,0],[1e-8,0,0]],[[1-1e-8,0,0],[1,0,0]],
    [[1,1-1e-8,0],[1,1,0]],[[1,1,1-1e-8],[1,1,1]],
  ]) {
   const before=morphFrame(w,h,defaults,...a as [number,number,number])
   const after=morphFrame(w,h,defaults,...b as [number,number,number])
   before.points.forEach((shape,i)=>shape.forEach((p,j)=>p.forEach((v,k)=>assert.ok(Math.abs(v-after.points[i][j][k])<1e-4))))
  }
  for(const args of [[0,0,0],[1,0,0],[1,1,0],[1,1,1]]) {
   const frame=morphFrame(w,h,defaults,...args as [number,number,number])
   assert.equal(frame.points[0].length,130)
  }
 }
 assert.equal(morphStart,1000)
})

test('shared orbit track is symmetric, arc-length parametrized and C1 at the tangent exit',()=>{
 for(const [w,h] of [[390,844],[1440,900],[844,390]]) {
  const track=orbitTrack(w,h),eps=1e-5
  assert.deepEqual(track.at(0).point,track.T)
  for(let k=0;k<2;k++) {
   assert.ok(Math.abs(track.at(-eps).tangent[k]-track.at(eps).tangent[k])<1e-6)
   const incoming=(track.at(0).point[k]-track.at(-eps).point[k])/eps
   assert.ok(Math.abs(incoming-track.V[k])<1e-6)
  }
  const frame=morphFrame(w,h,defaults,0,0)
  frame.points[0].forEach((p,i)=>p.forEach((v,k)=>assert.ok(Math.abs(v+frame.points[1][i][k]-2*track.C[k])<1e-9)))
  for(const s of [-200,-100,-1,1,100]) {
   const a=track.at(s).point,b=track.at(s+.001).point
   assert.ok(Math.abs(Math.hypot(b[0]-a[0],b[1]-a[1])-.001)<1e-8)
  }
 }
})

test('fuller symmetric comet profile stays separated from iris and final width matches barrier',()=>{
 assert.equal(BARRIER_WIDTH,2.2)
 for(const [w,h] of [[390,844],[1440,900]]) {
  const track=orbitTrack(w,h),frame=morphFrame(w,h,defaults,0,0)
  assert.ok(track.R-COMET_HALF_WIDTH*track.scale>82*track.scale)
  const measured=Math.max(...frame.points[1].slice(0,65).map((p,i)=>Math.hypot(p[0]-frame.points[1][129-i][0],p[1]-frame.points[1][129-i][1])))
  assert.ok(Math.abs(measured-(w<768?7:8.4))<0.001, `measured head width ${measured}px at ${w}px viewport`)
  const end=morphFrame(w,h,defaults,1,1,1)
  for(let i=0;i<=64;i++) {
   const a=end.points[1][i],b=end.points[1][129-i]
   assert.ok(Math.abs(Math.hypot(a[0]-b[0],a[1]-b[1])-BARRIER_WIDTH)<1e-9)
  }
 }
})
