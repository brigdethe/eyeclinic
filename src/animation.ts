import { measureFrame } from './perf.ts'
// One rAF per live animation; no refresh-rate gate or lost elapsed time.
// Hidden documents suspend deliberately and resume without a catch-up jump.
export function animate(draw: (delta: number) => boolean | void, firstFrameAtZero = false, stage = 'animation') {
  let frame = 0
  let stopped = false
  let last: number | undefined = firstFrameAtZero ? undefined : performance.now()
  const stop = () => {
    stopped = true
    cancelAnimationFrame(frame)
    document.removeEventListener('visibilitychange', visibility)
  }
  const tick = (now: number) => {
    frame = 0
    const delta = last === undefined ? 0 : Math.max(0, now - last)
    last = now
    if (measureFrame(stage, delta, () => draw(delta)) === false) stop()
    else if (!stopped) frame = requestAnimationFrame(tick)
  }
  const visibility = () => {
    cancelAnimationFrame(frame)
    frame = 0
    last = undefined
    if (!document.hidden && !stopped) frame = requestAnimationFrame(tick)
  }
  document.addEventListener('visibilitychange', visibility)
  if (!document.hidden) frame = requestAnimationFrame(tick)
  return stop
}
