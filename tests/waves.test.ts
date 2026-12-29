import { orbitTrack } from '../src/orbitTrack.ts'
import * as waveGeometry from '../src/waves.ts'
import {
  focusPlane,
  focusWeights,
  focusRegion,
  opticalBounds,
  taperedPath,
} from '../src/waves.ts'
import { createHash } from 'node:crypto'
import test from 'node:test'
import assert from 'node:assert/strict'
import { diagonal, advance, defaults, edit, path } from '../src/waves.ts'

test('all paths span the portrait and stay within amplitude over long runs', () => {
  for (const line of defaults) {
    const d = path(line, 1e6, -1e5)
    assert.match(d, /^M[\d.]+ 0 .* 840$/)
    const coords = d.replace(/[MQ]/g, '').split(' ').map(Number)
    assert.equal(coords.length, 338)
    coords.forEach((n, i) =>
      assert.ok(
        i % 2 ? n === (5 * (i - 1)) / 2 : Math.abs(n - 195) <= line.amplitude,
      ),
    )
  }
})

test('undulation changes shape even with travel stopped', () => {
  const line = { ...defaults[0], speed: 0 }
  const state = { travel: 0, bend: 0 }
  advance(state, line, 1)
  assert.equal(state.travel, 0)
  assert.notEqual(path(line, 0, 0), path(line, 0, state.bend))
})

test('travel reverses and depends on elapsed time', () => {
  const state = { travel: 0, bend: 0 }
  advance(state, defaults[0], 1)
  assert.ok(state.travel > 0)
  for (let i = 0; i < 60; i++)
    advance(state, { ...defaults[0], direction: -1 }, 1 / 60)
  assert.ok(Math.abs(state.travel) < 1e-12)
})

test('editing one line preserves defaults, neighbors and omitted parameters', () => {
  const changed = edit(defaults, 1, { opacity: 7, speed: 0 })
  assert.equal(defaults[1].opacity, 94)
  assert.deepEqual(changed[1], { ...defaults[1], opacity: 7, speed: 0 })
  defaults.forEach((line, i) => {
    if (i !== 1) assert.equal(changed[i], line)
  })
})

test('responsive diagonal has perpendicular offsets and overscanned endpoints', () => {
  for (const [w, h] of [
    [320, 568],
    [390, 844],
    [430, 932],
    [1440, 900],
  ]) {
    const [a, b, c, d, e, f] = diagonal(w, h)
    assert.ok(Math.abs(a * c + b * d) < 1e-10)
    const point = (x: number, y: number) => [
      a * x + c * y + e,
      b * x + d * y + f,
    ]
    assert.deepEqual(point(195, 0).map(Math.round), [w, 0])
    assert.deepEqual(point(195, 840).map(Math.round), [0, h])
    for (const x of [15, 375]) {
      const start = point(x, -420),
        end = point(x, 1260)
      assert.ok(start[0] > w || start[1] < 0)
      assert.ok(end[0] < 0 || end[1] > h)
    }
    assert.match(path(defaults[0], 0, 0, -420, 1260), / 1260$/)
  }
})

test('phone spread is 65 percent while tablet blends smoothly to unchanged desktop', () => {
  for (const width of [320, 390, 430, 600, 750, 900, 1440]) {
    const [a, b, c, d] = diagonal(width, 844)
    const ratio = Math.hypot(a, b) / Math.min(width / 390, 1)
    const expected = width <= 600 ? 0.65 : width >= 900 ? 1 : 0.825
    assert.ok(Math.abs(ratio - expected) < 1e-12)
    assert.equal(c, -width / 840)
    assert.equal(d, 844 / 840)
  }
  for (const edge of [600, 900]) {
    const left = Math.hypot(...diagonal(edge - 0.01, 844).slice(0, 2))
    const right = Math.hypot(...diagonal(edge + 0.01, 844).slice(0, 2))
    assert.ok(Math.abs(left - right) < 1e-8)
  }
})

test('optical envelope is centered at exact midpoint and independent of phase', () => {
  for (const [w, h] of [
    [390, 844],
    [1440, 900],
  ]) {
    const bounds = opticalBounds(w, h, defaults)
    assert.equal(bounds.midpoint, h / 2)
    assert.ok(Math.abs(bounds.left + bounds.right - w) < 1e-10)
    assert.ok(bounds.right - bounds.left < w)
    assert.deepEqual(
      bounds,
      opticalBounds(
        w,
        h,
        defaults.map((l) => ({ ...l, phase: l.phase + 80 })),
      ),
    )
    const ribbon = taperedPath(defaults[0], 0, 0, w, h)
    assert.ok(ribbon.endsWith(' Z'))
    assert.ok(!/NaN|Infinity/.test(ribbon))
    assert.notEqual(ribbon, taperedPath(defaults[0], 0.1, 0.2, w, h))
  }
})

test('slanted barrier and focus ramp share the diagonal coordinate system', () => {
  for (const [w, h] of [
    [320, 568],
    [390, 844],
    [1440, 900],
  ]) {
    const p = focusPlane(w, h, defaults)
    assert.deepEqual(p.origin, orbitTrack(w,h).T)
    assert.equal(p.length, Math.hypot(w,h)/2)
    const delta = p.end.map((v, i) => v - p.start[i])
    assert.ok(delta[0] > 0 && delta[1] > 0)
    assert.ok(Math.abs(delta[0] * p.axis[0] + delta[1] * p.axis[1]) < 1e-10)
    for (const point of [p.start, p.end, p.origin]) {
      const distance = point.reduce(
        (sum, v, i) => sum + (v - p.origin[i]) * p.axis[i],
        0,
      )
      assert.ok(Math.abs(distance) < 1e-10)
      assert.ok(focusWeights(Math.max(0, distance))[0] > 0.999999)
    }
    for (let t = 0; t <= 1; t += 0.01) {
      const weights = focusWeights(t)
      assert.ok(weights.every((v) => v >= 0 && v <= 1))
      assert.ok(Math.abs(weights.reduce((a, b) => a + b, 0) - 1) < 1e-12)
      const region = focusRegion(w, h, p.axis, 0, p.length)
      assert.ok(region.width > 0 && region.width <= w + 20)
      assert.ok(region.height > 0 && region.height <= h + 20)
    }
    assert.deepEqual(focusWeights(-1), [1, 0, 0, 0])
    assert.deepEqual(focusWeights(1), [0, 0, 0, 1])
  }
})

// Captured before removing the intermediate SVG string/parser. This checks
// exact ribbon coordinates, including rounding, at several sizes and phases.
test('ribbon generation preserves the approved output byte for byte', () => {
  const hash = createHash('sha256')
  for (const [width, height] of [[320, 568], [390, 844], [430, 932], [844, 390], [1440, 900]]) {
    for (const [travel, bend] of [[0, 0], [0.1, 0.2], [12.345, -3.21], [1e6, -1e5]]) {
      for (const line of [...defaults, { ...defaults[0], amplitude: 180, wavelength: 180, thickness: 4, phase: 360 }]) {
        hash.update(taperedPath(line, travel, bend, width, height) + '\n')
      }
    }
  }
  assert.equal(hash.digest('hex'), '96af6e5d8da1db4ab6e04f1a83603c68c2fa5d2e9463f6c6da06c22143e43880')
})

test('focus masks contain every nonzero gradient weight and reduce mobile surfaces', () => {
  assert.equal(typeof waveGeometry.focusMaskRegion, 'function')
  for (const [w, h] of [[390, 844], [844, 390], [1440, 900]]) {
    const plane = focusPlane(w, h, defaults)
    let area = 0
    for (let i = 0; i < 4; i++) {
      const r = waveGeometry.focusMaskRegion(w, h, plane.axis, plane.length, i)
      area += r.width * r.height
      for (let x = 0; x <= w; x += w / 20) for (let y = 0; y <= h; y += h / 20) {
        const t = ((x-plane.origin[0])*plane.axis[0]+(y-plane.origin[1])*plane.axis[1])/plane.length
        if (focusWeights(t)[i] > 0) assert.ok(x >= r.x && x <= r.x+r.width && y >= r.y && y <= r.y+r.height)
      }
    }
    if (w === 390) assert.ok(area < 4*w*h*0.8)
  }
})

test('viewport ribbon clipping retains all visible vertices and removes distant overscan', () => {
  for (const line of defaults) for (const [w,h] of [[390,844],[1440,900]]) {
    const full = taperedPath(line, 0.1, 0.2, w, h)
    const clipped = taperedPath(line, 0.1, 0.2, w, h, true)
    const pairs = (d: string) => [...d.matchAll(/(-?[\d.]+) (-?[\d.]+)/g)].map(m=>[Number(m[1]),Number(m[2])])
    const original = pairs(full), visible = pairs(clipped)
    assert.ok(visible.length < original.length * 0.7)
    for (const [x,y] of original) if (x>=0 && x<=w && y>=0 && y<=h) {
      assert.ok(visible.some(p=>p[0]===x && p[1]===y), 'original viewport vertex retained exactly')
    }
    for (const [x,y] of visible) {
      const length = Math.hypot(w,h), distance = ((w-x)*w+y*h)/length
      assert.ok(distance >= -50 && distance <= length+50)
    }
  }
})


test('stronger SVG blur padding covers four sigma without inflating mask regions', () => {
  for(const [w,h] of [[390,844],[1440,900]]) {
    const plane=focusPlane(w,h,defaults), guard=4*waveGeometry.FOCUS_BLURS[3]+1
    for(let layer=1;layer<4;layer++) {
      const [low,high]=waveGeometry.FOCUS_BANDS[layer]
      const mask=waveGeometry.focusMaskRegion(w,h,plane.axis,plane.length,layer)
      const filter=focusRegion(w,h,plane.axis,low*plane.length,high*plane.length,guard)
      assert.ok(Math.abs(filter.x-mask.x+(guard-10))<1e-10)
      assert.ok(Math.abs(filter.y-mask.y+(guard-10))<1e-10)
      assert.ok(Math.abs(filter.width-mask.width-2*(guard-10))<1e-10)
      assert.ok(Math.abs(filter.height-mask.height-2*(guard-10))<1e-10)
      assert.ok(guard>4*waveGeometry.FOCUS_BLURS[layer])
    }
  }
})
