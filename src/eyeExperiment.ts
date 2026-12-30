// Independent geometric study; no v1 imports, assets, React work or shared state.
const clamp = (v: number) => Math.max(0, Math.min(1, v))
const ease = (v: number) => { const t = clamp(v); return t * t * (3 - 2 * t) }
export function experimentFrame(ms: number, reduced = false) {
  if (reduced) return { growth: 1, opening: 1, iris: 1, rays: [1, 1, 1, 1, 1] }
  const growth = ease((ms - 200) / 500)
  const opening = ease((ms - 730) / 680)
  const clock = Math.max(0, ms - 2300) % 9300
  const since = clock >= 6500 ? clock - 6500 : clock >= 3000 ? clock - 3000 : clock
  const blink = ms < 2300 ? 0 : since < 100 ? ease(since / 100)
    : since < 150 ? 1 : since < 320 ? 1 - ease((since - 150) / 170) : 0
  return { growth, opening: opening * (1 - blink), iris: ease((ms - 870) / 500),
    rays: [ease((ms - 1450) / 330), ease((ms - 1580) / 350), ease((ms - 1580) / 350),
      ease((ms - 1730) / 370), ease((ms - 1730) / 370)] }
}
export function eyeGeometry(growth: number, opening: number) {
  return { halfWidth: 42 * growth, halfHeight: 42 * growth * opening, irisRadius: 19, pupilRadius: 11.5,
    strokeWidth: 3.2, rayLengths: [12, 11, 11, 8, 8] }
}
export function rayGeometry(index: number, progress = 1, growth = 1, opening = 1) {
  const angle = [0, -.42, .42, -.82, .82][index]
  const geo = eyeGeometry(growth, opening)
  // Keep each lash rooted on the moving upper lid, including during blinks.
  const start = { x: geo.halfWidth * Math.sin(angle), y: -geo.halfHeight * Math.cos(angle) }
  const length = geo.rayLengths[index] * progress
  const normal = { x: Math.sin(angle), y: -Math.cos(angle) }
  const tangent = { x: Math.cos(angle), y: Math.sin(angle) }
  const bend = (index === 0 ? .28 : Math.sign(angle) * .36) * length
  const root = geo.strokeWidth * .52 * progress
  // A filled, curved silhouette tapers from the lid into a fine swept tip.
  // Paired lashes mirror each other; the center has a small natural curl.
  return {
    start,
    left: { x: start.x - tangent.x * root, y: start.y - tangent.y * root },
    right: { x: start.x + tangent.x * root, y: start.y + tangent.y * root },
    controlLeft: { x: start.x + normal.x * length * .6 - tangent.x * root * .6,
      y: start.y + normal.y * length * .6 - tangent.y * root * .6 },
    controlRight: { x: start.x + normal.x * length * .6 + tangent.x * root * .6,
      y: start.y + normal.y * length * .6 + tangent.y * root * .6 },
    end: { x: start.x + normal.x * length + tangent.x * bend,
      y: start.y + normal.y * length + tangent.y * bend },
  }
}
export function eyeScale(width: number, height: number) {
  return Math.min(width / 160, height / 140)
}
export function trackingTarget(x: number, y: number, width: number, height: number) {
  let dx = (x - width / 2) / Math.max(width / 2, 1), dy = (y - height / 2) / Math.max(height / 2, 1)
  const length = Math.max(1, Math.hypot(dx, dy))
  dx /= length; dy /= length
  return { x: dx * 3.1, y: dy * 2.2 }
}
export function mountEyeExperiment(canvas: HTMLCanvasElement) {
  const ctx = canvas.getContext('2d')!
  const media = window.matchMedia('(prefers-reduced-motion: reduce)')
  let reduced = media.matches, disposed = false, frame = 0, elapsed = 0, previous: number | undefined
  let width = 160, height = 140, dpr = 1
  let gaze = { x: 0, y: 0 }, target = { x: 0, y: 0 }
  function draw() {
    const state = experimentFrame(elapsed, reduced), geo = eyeGeometry(state.growth, state.opening)
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    ctx.clearRect(0, 0, width, height)
    ctx.save(); ctx.translate(width / 2, height / 2)
    const scale = eyeScale(width, height)
    ctx.scale(scale, scale)
    ctx.strokeStyle = '#000000'; ctx.fillStyle = '#000000'; ctx.lineWidth = geo.strokeWidth; ctx.lineCap = 'round'; ctx.lineJoin = 'round'
    if (state.growth > 0) {
      // Equal radii give an exact circle when open; vertical collapse forms the lids.
      const outline = () => {
        ctx.beginPath()
        ctx.ellipse(0, 0, geo.halfWidth, geo.halfHeight, 0, 0, Math.PI * 2)
        ctx.closePath()
      }
      outline()
      ctx.save(); ctx.clip(); ctx.globalAlpha = state.iris
      ctx.beginPath(); ctx.arc(gaze.x, gaze.y, geo.irisRadius, 0, Math.PI * 2); ctx.stroke()
      ctx.beginPath(); ctx.arc(gaze.x, gaze.y, geo.pupilRadius, 0, Math.PI * 2); ctx.fill()
      ctx.restore(); outline(); ctx.stroke()
    }
    // Short curved lashes grow from the same moving lid throughout each blink.
    state.rays.forEach((progress, i) => {
      if (!progress) return
      const ray = rayGeometry(i, progress, state.growth, state.opening)
      ctx.globalAlpha = progress
      ctx.beginPath(); ctx.moveTo(ray.left.x, ray.left.y)
      ctx.quadraticCurveTo(ray.controlLeft.x, ray.controlLeft.y, ray.end.x, ray.end.y)
      ctx.quadraticCurveTo(ray.controlRight.x, ray.controlRight.y, ray.right.x, ray.right.y)
      ctx.closePath(); ctx.fill()
    })
    ctx.restore()
  }
  function resize() {
    const box = canvas.getBoundingClientRect()
    width = Math.max(1, box.width); height = Math.max(1, box.height)
    dpr = Math.min(3, window.devicePixelRatio || 1)
    canvas.width = Math.round(width * dpr); canvas.height = Math.round(height * dpr)
    draw()
  }
  function tick(now: number) {
    frame = 0
    if (disposed || document.hidden || reduced) return
    const delta = previous === undefined ? 0 : Math.max(0, now - previous)
    previous = now; elapsed += delta
    const follow = 1 - Math.exp(-delta / 160)
    gaze.x += (target.x - gaze.x) * follow; gaze.y += (target.y - gaze.y) * follow
    draw(); frame = requestAnimationFrame(tick)
  }
  function sync() {
    cancelAnimationFrame(frame); frame = 0; previous = undefined
    if (!disposed && !document.hidden && !reduced) frame = requestAnimationFrame(tick)
    else if (!disposed) draw()
  }
  function preference() {
    reduced = media.matches
    if (reduced) { elapsed = Math.max(elapsed, 2200); gaze = { x: 0, y: 0 }; target = { x: 0, y: 0 } }
    sync()
  }
  function pointer(event: PointerEvent) {
    if (!reduced) target = trackingTarget(event.clientX, event.clientY, window.innerWidth, window.innerHeight)
  }
  function reset() { target = { x: 0, y: 0 } }
  const observer = new ResizeObserver(resize)
  observer.observe(canvas)
  resize(); sync()
  window.addEventListener('resize', resize)
  window.addEventListener('pointermove', pointer, { passive: true })
  window.addEventListener('pointerdown', pointer, { passive: true })
  window.addEventListener('pointerup', reset, { passive: true })
  window.addEventListener('pointerout', reset)
  document.addEventListener('visibilitychange', sync)
  media.addEventListener('change', preference)
  return () => {
    if (disposed) return
    disposed = true; cancelAnimationFrame(frame); observer.disconnect()
    window.removeEventListener('resize', resize)
    window.removeEventListener('pointermove', pointer); window.removeEventListener('pointerdown', pointer)
    window.removeEventListener('pointerup', reset); window.removeEventListener('pointerout', reset)
    document.removeEventListener('visibilitychange', sync); media.removeEventListener('change', preference)
  }
}
