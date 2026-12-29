import test from 'node:test'
import assert from 'node:assert/strict'
import { animate } from '../src/animation.ts'

test('scheduler delivers every fractional frame, suspends hidden work, and cleans up', () => {
  const originals = Object.getOwnPropertyDescriptors(globalThis)
  let now = 0, next = 0, hidden = false
  const pending = new Map<number, FrameRequestCallback>(), listeners = new Set<() => void>()
  Object.defineProperties(globalThis, {
    performance: { configurable: true, value: { now: () => now } },
    document: { configurable: true, value: { get hidden() { return hidden }, addEventListener: (_: string, fn: () => void) => listeners.add(fn), removeEventListener: (_: string, fn: () => void) => listeners.delete(fn) } },
    requestAnimationFrame: { configurable: true, value: (fn: FrameRequestCallback) => { pending.set(++next, fn); return next } },
    cancelAnimationFrame: { configurable: true, value: (id: number) => pending.delete(id) },
  })
  try {
    const deltas: number[] = []
    const stop = animate(delta => { deltas.push(delta) }, true)
    const step = (delta: number) => { now += delta; const batch = [...pending.values()]; pending.clear(); batch.forEach(fn=>fn(now)) }
    step(200); step(16.5); step(16.75); step(500)
    assert.deepEqual(deltas, [0,16.5,16.75,500])
    assert.equal(pending.size, 1)
    hidden = true; listeners.forEach(fn=>fn()); step(5000)
    assert.equal(pending.size, 0)
    hidden = false; listeners.forEach(fn=>fn()); step(200)
    assert.equal(deltas.at(-1), 0, 'resume at current geometry without hidden-time backlog')
    stop(); assert.equal(pending.size, 0); assert.equal(listeners.size, 0)
    animate(()=>false); step(16)
    assert.equal(pending.size, 0); assert.equal(listeners.size, 0)
  } finally {
    for (const key of ['performance','document','requestAnimationFrame','cancelAnimationFrame']) {
      if (originals[key]) Object.defineProperty(globalThis,key,originals[key]); else Reflect.deleteProperty(globalThis,key)
    }
  }
})
