import test from 'node:test'
import assert from 'node:assert/strict'
import { fragmentShader } from '../src/ribbonShaders.ts'
import { defaults, focusContrast, focusPlane, focusWeights, FOCUS_BLURS, FOCUS_NODES, FOCUS_STOPS } from '../src/waves.ts'

// Execute the shipping scalar GLSL as JS; no separate reference implementation
// of the shader. This checks math, not GPU compilation/rasterization.
function profile(pixel: number, crisp=0) {
  const source=fragmentShader.slice(fragmentShader.indexOf('float erfApprox'),fragmentShader.indexOf('void main()'))
    .replace(/float (\w+)\(/g,'function $1(')
    .replace(/\bfloat\b(?=\s+\w+\s*[,\)])/g,'')
    .replace(/\bfloat\b/g,'let')
  const clamp=(v:number,a:number,b:number)=>Math.max(a,Math.min(b,v))
  const smoothstep=(a:number,b:number,v:number)=>{const t=clamp((v-a)/(b-a),0,1);return t*t*(3-2*t)}
  return new Function('u_pixel','u_crisp','abs','sign','exp','sqrt','min','max','clamp','smoothstep','mix',source+';return {focusProfile,blurred,focusContrast,profileContrast}')(
    pixel,crisp,Math.abs,Math.sign,Math.exp,Math.sqrt,Math.min,Math.max,clamp,smoothstep,(a:number,b:number,t:number)=>a*(1-t)+b*t,
  ) as {focusProfile:(d:number,h:number,t:number)=>number;blurred:(d:number,h:number,s:number)=>number;focusContrast:(t:number)=>number;profileContrast:(t:number)=>number}
}

test('shipping focus shader agrees with SVG weights continuously across every boundary',()=>{
  const {focusProfile:p,blurred}=profile(0.5)
  for(const d of [0,0.2,0.5,1,2,5,10]) for(const h of [0.08,0.275,0.675,2.7]) {
    const crisp=profile(0.5,1).focusProfile(d,h,0)
    for(let t=-0.01;t<=1.01;t+=0.005) {
      const weights=focusWeights(t),expected=weights[0]*crisp+weights[1]*blurred(d,h,FOCUS_BLURS[1])+weights[2]*blurred(d,h,FOCUS_BLURS[2])+weights[3]*blurred(d,h,FOCUS_BLURS[3])
      assert.ok(Math.abs(p(d,h,t)-expected)<1e-12)
      assert.ok(p(d,h,t)>=0&&p(d,h,t)<=1)
    }
    for(const edge of FOCUS_NODES) {
      assert.ok(Math.abs(p(d,h,edge-1e-6)-p(d,h,edge+1e-6))<1e-9)
    }
    assert.equal(p(d,h,-1),crisp)
    assert.equal(p(d,h,0),crisp,'absolute crispness at the barrier')
  }
})

test('blur and subpixel antialiasing conserve ribbon energy at every focus',()=>{
  for(const pixel of [0.5,1]) {
    const {focusProfile:p}=profile(pixel)
    for(const h of [0.08,0.275,0.675,2.7]) for(const t of [0,0.06,0.12,0.27,0.42,0.8,1]) {
      let area=0
      for(let d=-30;d<=30;d+=0.005) area+=p(d,h,t)*0.005
      assert.ok(Math.abs(area-2*h)<0.00005,`energy ${area} expected ${2*h}, t=${t}`)
      for(const d of [0,0.2,1,2,8]) assert.ok(Math.abs(p(d,h,t)-p(-d,h,t))<1e-12)
    }
  }
})


test('lower waves soften with reduced contrast, sharpen near the true tangent, and are exact above it',()=>{
  const shader=profile(0.5)
  for(let t=-0.1;t<=1.1;t+=0.001) {
    assert.ok(Math.abs(shader.focusContrast(t)-focusContrast(t))<1e-12)
  }
  assert.equal(focusContrast(-1),1)
  assert.equal(focusContrast(0),1)
  assert.equal(focusContrast(0.6),0.84)
  assert.equal(focusContrast(1),0.84)
  assert.deepEqual(FOCUS_BLURS,[0,1.2,2.6,4.2])
  const peak=(t:number)=>shader.focusProfile(0,0.5,t)*shader.focusContrast(t)
  assert.ok(peak(0)>peak(0.06) && peak(0.06)>peak(0.12))
  assert.ok(peak(0.12)>peak(0.42) && peak(0.42)>peak(1))
  assert.ok(peak(0)-peak(0.12)>0.6,'visible near-barrier sharpening')
  for(const edge of [...FOCUS_NODES,0.6]) {
    const eps=1e-5
    assert.ok(Math.abs(peak(edge-eps)-peak(edge+eps))<eps*2,'no focus/contrast snap')
    const slopeLeft=(peak(edge)-peak(edge-eps))/eps
    const slopeRight=(peak(edge+eps)-peak(edge))/eps
    assert.ok(Math.abs(slopeLeft-slopeRight)<0.01,'continuous first derivative')
  }
  for(const [w,h] of [[320,568],[390,844],[844,390],[1440,900]]) {
    const plane=focusPlane(w,h,defaults)
    // Any point along the actual tangent (not a viewport midpoint line) is
    // perfectly crisp. The positive axis is strictly the defocused side.
    const tAt=(p:number[])=>p.reduce((sum,v,i)=>sum+(v-plane.origin[i])*plane.axis[i],0)/plane.length
    for(const normalOffset of [-200,-50,0,50,200]) {
      const on=plane.origin.map((v,i)=>v+plane.normal[i]*normalOffset)
      assert.ok(Math.abs(tAt(on))<1e-14)
      for(const distance of [-100,-1,0]) {
        const point=on.map((v,i)=>v+plane.axis[i]*distance)
        const t=Math.min(0,tAt(point))
        assert.equal(shader.focusProfile(0,0.5,t),1)
        assert.equal(shader.focusContrast(t),1)
      }
      const below=on.map((v,i)=>v+plane.axis[i]*0.12*plane.length)
      assert.ok(Math.abs(tAt(below)-0.12)<1e-14)
      assert.ok(peak(tAt(below))<peak(0))
    }
  }
})

test('existing SVG stop interpolation approximates shared analytic focus and contrast within 0.003',()=>{
  assert.ok(FOCUS_STOPS.length<=50,'no new masks, filters or per-frame stops')
  for(const node of [...FOCUS_NODES,0.6]) assert.ok(FOCUS_STOPS.includes(node))
  for(let t=0;t<=1;t+=0.0005) {
    const j=FOCUS_STOPS.findIndex(node=>node>=t)
    const lo=FOCUS_STOPS[Math.max(0,j-1)],hi=FOCUS_STOPS[Math.max(0,j)]
    const u=hi===lo?0:(t-lo)/(hi-lo)
    for(let layer=0;layer<4;layer++) {
      const stop=(at:number)=>focusWeights(at)[layer]*focusContrast(at)
      const interpolated=stop(lo)*(1-u)+stop(hi)*u
      assert.ok(Math.abs(interpolated-stop(t))<0.003)
    }
  }
})


test('shared barrier bypasses wave contrast while no-filters mode retains its diagnostic behavior',()=>{
  const barrier=profile(0.5,2), debug=profile(0.5,1), crisp=profile(0.5,1).focusProfile(0,0.5,0)
  for(const t of [-1,0,0.12,0.42,1,2]) {
    assert.equal(barrier.focusProfile(0,0.5,t),crisp)
    assert.equal(barrier.profileContrast(t),1,'persistent and standalone barrier share unchanged .22 opacity')
    assert.equal(debug.focusProfile(0,0.5,t),crisp)
    assert.equal(debug.profileContrast(t),focusContrast(t))
  }
})
