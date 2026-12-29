import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import * as timing from '../src/preloader.ts'
import { introFrame, introTiming, handoffTime, revealProgress, revealClip, cyanCometPath, greenCometPath } from '../src/preloader.ts'

test('rounded caps preserve the supplied tapered trailing silhouettes', () => {
  assert.equal(cyanCometPath, 'M56 110 C85 33 133 14 189 17 C265 20 332 76 338 157 C338.9 169.15 317.276 170.3605 315.95 158.35 C308.15 87.7 257.8 35.3 194.4 29.6 C133.45 20.3 84.1 47.4 56 110 Z')
  assert.equal(greenCometPath, 'M2 155 C-0.025 144.425 23.312 144.36 24.95 155 C36.65 231 88.75 280.45 158.45 285.05 C219.35 291.3 263.4 249.6 282 201 C276 246 236 294 176 299 C91 307 20 249 2 155 Z')
  // Béziers remain in their control-point convex hull. Every control point
  // fits inside the padded rotation circle centered on the fixed pupil.
  for (const path of [cyanCometPath, greenCometPath]) {
    const coords = path.match(/-?\d+(?:\.\d+)?/g)!.map(Number)
    for (let i = 0; i < coords.length; i += 2) {
      assert.ok(Math.hypot(coords[i] - 166, coords[i + 1] - 159) < 240)
    }
  }
})

test('translated artwork rotates around normalized pupil without clipping at any angle', () => {
  const pivot = [166 + 74, 159 + 81]
  assert.deepEqual(pivot, [240, 240])
  for (const path of [cyanCometPath, greenCometPath]) {
    const coords = path.match(/-?\d+(?:\.\d+)?/g)!.map(Number)
    for (let i = 0; i < coords.length; i += 2) {
      const x = coords[i] + 74 - pivot[0], y = coords[i + 1] + 81 - pivot[1]
      // Rotating a Bézier rotates its entire control-point convex hull.
      // The radial bound proves containment for every angle, not just samples.
      assert.ok(Math.hypot(x, y) < 240)
      for (let degrees = 0; degrees <= 360; degrees++) {
        const angle = degrees * Math.PI / 180
        const rx = pivot[0] + x * Math.cos(angle) - y * Math.sin(angle)
        const ry = pivot[1] + x * Math.sin(angle) + y * Math.cos(angle)
        assert.ok(rx > 0 && rx < 480 && ry > 0 && ry < 480)
      }
    }
  }
})

test('both rounded leading caps match incoming and outgoing outline tangents', () => {
  const sameDirection = (a: number[], b: number[]) => {
    assert.ok(Math.abs(a[0] * b[1] - a[1] * b[0]) < 1e-10, 'cap joins are tangent aligned')
    assert.ok(a[0] * b[0] + a[1] * b[1] > 0)
  }
  sameDirection([338-332,157-76], [338.9-338,169.15-157])
  sameDirection([315.95-317.276,158.35-170.3605], [308.15-315.95,87.7-158.35])
  sameDirection([2-20,155-249], [-0.025-2,144.425-155])
  sameDirection([24.95-23.312,155-144.36], [36.65-24.95,231-155])
  // Slimmer caps remain outside the fixed iris (right/left respectively).
  assert.ok(Math.min(338,338.9,317.276,315.95) > 166+82)
  assert.ok(Math.max(2,-0.025,23.312,24.95) < 166-82)
})

test('head thickness is 45 percent while original outer radius and tapered tips remain', () => {
  const points = (path: string) => path.match(/-?\d+(?:\.\d+)?/g)!.map(Number)
  const cyan = points(cyanCometPath), green = points(greenCometPath)
  // Cyan: outer head is the endpoint of its second cubic; inner head is
  // the rounded cap endpoint. Green starts at its outer head.
  assert.ok(Math.abs(Math.hypot(cyan[18]-cyan[12],cyan[19]-cyan[13]) / Math.hypot(289-338,160-157) - 0.45) < 1e-12)
  assert.ok(Math.abs(Math.hypot(green[6]-green[0],green[7]-green[1]) / 51 - 0.45) < 1e-12)
  assert.ok(cyanCometPath.startsWith('M56 110 C85 33 133 14 189 17 C265 20 332 76 338 157 '))
  assert.ok(cyanCometPath.endsWith('56 110 Z'))
  assert.ok(greenCometPath.endsWith('282 201 C276 246 236 294 176 299 C91 307 20 249 2 155 Z'))
})

test('single-comet timeline has no repeated spins or whole-logo fade', () => {
 assert.deepEqual(introTiming,{rest:1000,approach:480,sweep:400,flatten:480,reveal:500})
 assert.equal(handoffTime,2360)
 for(const [time,phase] of [[0,'rest'],[999,'rest'],[1000,'combine'],[1479,'combine'],[1480,'sweep'],[1880,'flatten'],[2360,'reveal'],[2860,'done']] as const) assert.equal(introFrame(time).phase,phase)
 for(const t of [1000,1480,1880,2359]) assert.equal(introFrame(t).opacity,1)
 assert.equal(introFrame(2610).waves,.5)
 for(const t of [0,1200,1600,2000]) assert.equal(introFrame(t,true).phase,'done')
 const css=readFileSync(new URL('../src/style.css',import.meta.url),'utf8')
 assert.ok(!css.includes('intro-cruise')&&!css.includes('intro-settle')&&!css.includes('@keyframes'))
 assert.match(css,/transform-origin: 240px 240px/)
 assert.match(css,/142.857px/);assert.match(css,/171.429px/)
})

test('500ms reveal is continuous, clamped and releases the explicit fallback clip', () => {
  assert.equal(revealProgress(-20), 0)
  assert.equal(revealProgress(0), 0)
  assert.equal(revealProgress(250), 0.5)
  assert.equal(revealProgress(500), 1)
  assert.equal(revealProgress(900), 1)
  assert.equal(revealClip(0), 'polygon(0% 100%, 0% 100%, 0% 100%)')
  assert.equal(revealClip(0.5), 'polygon(0% 100%, 0% 0%, 100% 100%)')
  assert.equal(revealClip(1), 'none')
})

test('clock preserves elapsed time under dropped frames instead of slowing simulation', () => {
  const advance = timing.advanceIntroTime
  assert.equal(advance(1000, 500), 1500)
  assert.equal(advance(1000, -10), 1000)
  for (const dt of [1000 / 60, 1000 / 30, 100, 200]) {
    let elapsed = 0
    for (let i = 0; i < 30; i++) elapsed = advance(elapsed, dt)
    assert.ok(Math.abs(elapsed - dt * 30) < 1e-8)
  }
  assert.equal(introFrame(advance(3500, 200)).phase, 'done')
})
