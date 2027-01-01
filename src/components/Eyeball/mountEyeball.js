import * as THREE from 'three'
import { createEyeball } from './createEyeball.js'

// How far the eye turns, in radians: x is up and down, y is side to side.
const REACH = { x: 0.42, y: 0.55 }
const TILT = { up: 0.8, down: 0.66 }
const LIMIT = { up: -0.95, down: 0.92 } // Any further and the pupil leaves the front.
const FIRST_GLANCE = 1400 // Lets the headline finish entering.
const GLANCE_AFTER_LEAVING = 700

// Until `isAwake` returns true, the eye faces forward and is drawn at the size it
// is scaled down to inside the preloader, which keeps its edge smooth. `getTilt`
// gives -1 to 1: how far to lean its gaze from up to down. It keeps looking around.
export function mountEyeball(container, { isAwake, getTilt, onReady, onError }) {
  const renderer = new THREE.WebGLRenderer({ alpha: true, depth: false, stencil: false })
  renderer.toneMapping = THREE.ACESFilmicToneMapping
  renderer.toneMappingExposure = 0.92

  const scene = new THREE.Scene()
  const camera = new THREE.PerspectiveCamera(20.9, 1, 1, 12)
  camera.position.z = 6.1
  const eye = createEyeball(renderer, { iris: 'blue', pupil: 0.43 })
  eye.setLight(1.001)
  scene.add(eye)

  const canvas = renderer.domElement
  canvas.setAttribute('role', 'img')
  canvas.setAttribute('aria-label', 'A realistic eyeball that looks around and follows the cursor.')
  container.appendChild(canvas)

  const events = new AbortController()
  const options = { signal: events.signal }
  const target = { x: 0, y: 0 }
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)')

  // With no pointer on the page, the eye looks around by itself.
  let hasPointer = false
  let nextGlance = Infinity
  let glances = 0
  const glance = (now) => {
    const from = { ...target }
    if (++glances % 3 === 0) {
      target.x = target.y = 0 // Every third look meets the visitor's gaze.
    } else {
      do {
        target.x = THREE.MathUtils.randFloatSpread(1.3) * REACH.x
        target.y = THREE.MathUtils.randFloatSpread(1.9) * REACH.y
      } while (Math.hypot(target.x - from.x, target.y - from.y) < 0.3)
    }
    nextGlance = now + THREE.MathUtils.randFloat(900, 2400)
  }
  // Also fires when a finger lifts, so the eye looks around on phones.
  document.documentElement.addEventListener('pointerleave', () => {
    hasPointer = false
    nextGlance = performance.now() + GLANCE_AFTER_LEAVING
  }, options)

  const pointer = { x: 0, y: 0 }
  const lookAtPointer = () => {
    const bounds = canvas.getBoundingClientRect()
    const scale = Math.max(window.innerWidth, window.innerHeight) / 2
    target.y = THREE.MathUtils.clamp((pointer.x - bounds.left - bounds.width / 2) / scale, -1, 1) * REACH.y
    target.x = THREE.MathUtils.clamp((pointer.y - bounds.top - bounds.height / 2) / scale, -1, 1) * REACH.x
  }
  window.addEventListener('pointermove', (event) => {
    hasPointer = true
    pointer.x = event.clientX
    pointer.y = event.clientY
    lookAtPointer()
  }, options)
  // Scrolling moves the eye under a still pointer.
  window.addEventListener('scroll', () => { if (hasPointer) lookAtPointer() }, { ...options, passive: true })

  let needsRender = true
  let ready = false
  let awake = false
  const resize = () => {
    const size = container.clientWidth
    const scale = awake ? 1 : container.getBoundingClientRect().width / size
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2) * scale)
    renderer.setSize(size, size)
    needsRender = true
  }
  const observer = new ResizeObserver(resize)
  observer.observe(container)
  resize()

  // Rest while the hero is scrolled out of view.
  let visible = true
  const visibility = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting })
  visibility.observe(container)

  let disposed = false
  let last = 0
  renderer.compileAsync(scene, camera).then(() => {
    if (disposed) return
    renderer.setAnimationLoop((now) => {
      const delta = Math.min((now - last) / 1000 || 0.016, 0.05)
      last = now
      const ease = reducedMotion.matches ? 1 : 1 - Math.exp(-delta * 16)
      if (!awake && isAwake()) {
        awake = true
        nextGlance = now + FIRST_GLANCE
        resize()
      }
      if (ready && !visible) return
      if (awake && !hasPointer && !reducedMotion.matches && now >= nextGlance) glance(now)
      const tilt = getTilt()
      const lean = tilt * (tilt < 0 ? TILT.up : TILT.down)
      const goalX = THREE.MathUtils.clamp(lean + target.x * (1 - Math.abs(tilt) * 0.5), LIMIT.up, LIMIT.down)
      const goalY = target.y
      const moving = awake && Math.abs(goalX - eye.rotation.x) + Math.abs(goalY - eye.rotation.y) > 0.00001
      if (!needsRender && !moving) return
      if (moving) {
        eye.rotation.x += (goalX - eye.rotation.x) * ease
        eye.rotation.y += (goalY - eye.rotation.y) * ease
      }
      renderer.render(scene, camera)
      needsRender = false
      if (!ready) {
        ready = true
        onReady()
      }
    })
  }).catch((error) => { if (!disposed) onError(error) })

  return () => {
    disposed = true
    events.abort()
    observer.disconnect()
    visibility.disconnect()
    renderer.setAnimationLoop(null)
    eye.dispose()
    renderer.dispose()
    canvas.remove()
  }
}
