import { BARRIER_WIDTH } from '../src/orbitTrack.ts'
import test from 'node:test'
import assert from 'node:assert/strict'
import { defaults, taperedPath, focusPlane } from '../src/waves.ts'
import { backingSize, createRibbon, fillBarrier, fillRibbon, MAX_DPR, MAX_PIXELS, sampleCenters } from '../src/ribbonGeometry.ts'

test('GPU centerline matches every original SVG ribbon midpoint and thickness', () => {
  const ribbon = createRibbon()
  for (const [w,h] of [[320,568],[390,844],[430,932],[844,390],[1440,900]]) {
    for (const [travel,bend] of [[0,0],[0.1,0.2],[12.345,-3.21]]) {
      for (const line of [...defaults, {...defaults[0], amplitude:180, wavelength:180, thickness:4}]) {
        sampleCenters(ribbon.centers,line,travel,bend,w,h)
        const svg = [...taperedPath(line,travel,bend,w,h).matchAll(/(-?[\d.]+) (-?[\d.]+)/g)].map(m=>[+m[1],+m[2]])
        assert.equal(svg.length,ribbon.centers.length)
        const count = svg.length/2
        for (let i=0;i<count;i++) {
          const left=svg[i],right=svg[svg.length-1-i],x=ribbon.centers[2*i],y=ribbon.centers[2*i+1]
          assert.ok(Math.abs((left[0]+right[0])/2-x)<=0.00501)
          assert.ok(Math.abs((left[1]+right[1])/2-y)<=0.00501)
          const thickness=line.thickness*(1.35-0.8*Math.max(0,Math.min(y/h,1)))
          assert.ok(Math.abs(Math.hypot(left[0]-right[0],left[1]-right[1])-thickness)<0.015)
        }
      }
    }
  }
})

test('bounded GPU strips reuse storage and retain centerline coverage and taper', () => {
  const ribbon = createRibbon(), centers=ribbon.centers, vertices=ribbon.vertices
  for (const [w,h] of [[390,844],[1440,900]]) for (const line of defaults) {
    const count=fillRibbon(ribbon,line,0.3,0.4,w,h,0.5)
    assert.ok(count>300 && count<400)
    assert.equal(ribbon.centers,centers);assert.equal(ribbon.vertices,vertices)
    const fromCenters = Array.from({length:centers.length/2},(_,i)=>[centers[i*2],centers[i*2+1]])
    const submitted=[]
    for(let i=0;i<count*4;i+=8) {
      const x=(vertices[i]+vertices[i+4])/2,y=(vertices[i+1]+vertices[i+5])/2
      assert.equal(vertices[i+2],-vertices[i+6])
      assert.equal(vertices[i+3],vertices[i+7])
      assert.ok(Math.abs(vertices[i+3]-line.thickness*(1.35-0.8*Math.max(0,Math.min(y/h,1)))/2)<1e-6)
      assert.ok(fromCenters.some(p=>Math.hypot(x-p[0],y-p[1])<0.0002))
      submitted.push([x,y])
    }
    for(const p of fromCenters) if(p[0]>=0&&p[0]<=w&&p[1]>=0&&p[1]<=h) {
      assert.ok(submitted.some(s=>Math.hypot(s[0]-p[0],s[1]-p[1])<0.0002))
    }
  }
})

test('DPR and pixel budgets hold across phones, rotation, desktop and extreme DPR', () => {
  for(const [w,h] of [[390,844],[844,390],[1440,900],[3840,2160]]) for(const dpr of [1,2,3,4]) {
    const size=backingSize(w,h,dpr)
    assert.ok(size.width*size.height<=MAX_PIXELS)
    assert.ok(size.width/w<=Math.min(MAX_DPR,dpr))
    assert.ok(size.height/h<=Math.min(MAX_DPR,dpr))
    assert.ok(size.width>0 && size.height>0)
    const limited=backingSize(w,h,dpr,1024)
    assert.ok(limited.width<=1024&&limited.height<=1024)
  }
  assert.deepEqual(backingSize(390,844,3),{width:780,height:1688})
})

test('GPU barrier shares exact SVG endpoints and uses shared barrier width', () => {
  const out=new Float32Array(16)
  for(const [w,h] of [[390,844],[1440,900]]) {
    const plane=focusPlane(w,h,defaults)
    assert.equal(fillBarrier(out,plane.start,plane.end,0.5),4)
    for(const [i,p] of [[0,plane.start],[8,plane.end]] as const) {
      assert.ok(Math.abs((out[i]+out[i+4])/2-p[0])<0.0001)
      assert.ok(Math.abs((out[i+1]+out[i+5])/2-p[1])<0.0001)
      assert.ok(Math.abs(out[i+3]-BARRIER_WIDTH/2)<1e-7)
    }
  }
})
