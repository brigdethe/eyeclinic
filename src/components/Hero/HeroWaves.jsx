import { useEffect, useRef } from 'react'
import mountLensWaves from '../LensWaves/mountLensWaves.js'

const SWING = 2.3 // How many times wider they swing than on the prefooter card.
const GATHER = 3.6 // How far from the eye's place the waves start to close in, in eye radii.
const WAIST = 0.16 // How narrow they get there: a waist, not a knot, as it shows once the eye leaves.
const THICKNESS = { waist: 1.5, open: 3 }
const BLUR = { waist: 1.6, open: 4 } // CSS px. Still soft at the waist, but fine enough to look thin.
const STRENGTH = 0.55 // Any stronger and the words over them are harder to read.

const mix = (a, b, t) => a + (b - a) * t
const smooth = (t) => { const v = Math.min(Math.max(t, 0), 1); return v * v * (3 - 2 * v) }

// A curve through four points, and its direction, at `t`.
const curve = (points, t) => {
  const s = 1 - t
  const [a, b, c, d] = points
  const [x, y] = [0, 1].map((i) => s ** 3 * a[i] + 3 * s * s * t * b[i] + 3 * s * t * t * c[i] + t ** 3 * d[i])
  const [dx, dy] = [0, 1].map((i) => 3 * s * s * (b[i] - a[i]) + 6 * s * t * (c[i] - b[i]) + 3 * t * t * (d[i] - c[i]))
  return { x, y, dx, dy }
}

// The waves' way across the first screen, from its top right, 0, to its bottom left, 1, behind
// the eye's place in the headline, where they narrow and thin out. The shape is fixed: it is
// the same wherever the eye is, and with or without it.
const path = ({ x, y, radius, screen }) => (width) => {
  const from = [width * 1.04, -screen * 0.05]
  const to = [-width * 0.04, screen * 1.02]
  const lengths = [from, to].map((end) => Math.hypot(end[0] - x, end[1] - y))
  const whole = lengths[0] + lengths[1]
  const eyeAt = lengths[0] / whole
  // Both halves pass the eye in the same direction, so there is no corner.
  const across = Math.hypot(to[0] - from[0], to[1] - from[1])
  const heading = [(to[0] - from[0]) / across, (to[1] - from[1]) / across]
  const beside = (sign, length) => [x + sign * heading[0] * length * 0.4, y + sign * heading[1] * length * 0.4]
  const third = (end, near) => [mix(end[0], near[0], 0.45), mix(end[1], near[1], 0.45)]
  const [before, after] = [beside(-1, lengths[0]), beside(1, lengths[1])]
  const upper = [from, third(from, before), before, [x, y]]
  const lower = [[x, y], after, third(to, after), to]

  const place = (u) => {
    const inside = Math.min(Math.max(u, 0), 1)
    const at = inside < eyeAt ? curve(upper, inside / eyeAt) : curve(lower, (inside - eyeAt) / (1 - eyeAt))
    // Straight on past either corner.
    const slant = Math.hypot(at.dx, at.dy)
    at.x += ((u - inside) * whole * at.dx) / slant
    at.y += ((u - inside) * whole * at.dy) / slant
    const wide = mix(WAIST, 1, smooth((Math.abs(u - eyeAt) * whole) / (radius * GATHER)))
    at.swing = SWING * wide
    at.thickness = mix(THICKNESS.waist, THICKNESS.open, wide)
    at.blur = mix(BLUR.waist, BLUR.open, wide)
    at.strength = STRENGTH
    return at
  }
  // On phones the way is short for so wide a swing, so the bends are longer to stay smooth.
  place.bends = Math.min(whole / 1500, 1)
  return place
}

// White waves behind the headline, soft all along, which sway in place and never travel.
// `eye` is the ref from useHeroScroll with the eye's place. They are set up under the preloader
// and drawn in once `awake`, as the headline enters.
export default function HeroWaves({ eye, awake }) {
  const ref = useRef(null)
  const awakeRef = useRef(awake)

  useEffect(() => {
    awakeRef.current = awake
  }, [awake])

  useEffect(() => mountLensWaves(ref.current, {
    shape: { path: (width) => path(eye.current)(width), inPlace: true },
    isAwake: () => awakeRef.current,
    delay: 0.3, // The preloader has mostly cleared.
    reveal: 1.5,
    ease: (t) => 1 - (1 - t) ** 2.5, // Quick at first, so they are seen at once.
    maxPixels: 4_000_000,
  }), [eye])

  return <canvas className="hero-waves" ref={ref} aria-hidden="true" />
}
