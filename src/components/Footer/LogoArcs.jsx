import { useEffect, useRef } from 'react'

const EVERY = 3 // Seconds from one spin to the next.
const FIRST = 1.2 // Lets the name finish arriving.
const TURNS = -3 // Backwards, so that each arc's narrow end, its head, goes first.
const DAMPING = 0.84 // Just under 1, so an arc swings a little past its place and eases back.
const GATHER = 0.45 // Seconds over which the pull builds up.

// Each arc's shape, measured from the client's logo, and how strongly it is pulled round. The
// green one is a touch weaker, so it trails. Any more and the blue one would run into it.
const ARCS = [
  { colour: 'var(--logo-blue)', pull: 3.5, path: 'M494.2 208.4C491 195.9 485.2 156.2 475.1 133.3C465 110.4 449.8 88.6 433.3 70.9C416.8 53.2 396.4 38.1 376 26.9C355.6 15.7 332.7 8 310.8 3.8C289 -0.4 265.9 -0.9 244.7 1.5C223.5 3.9 202.3 9.9 183.5 18.2C164.7 26.5 146.9 38 132.1 51C117.3 64.1 102.2 83.1 94.5 96.3C86.8 109.6 87.2 124.8 85.7 130.5C89.4 126.5 98.2 116.9 107.9 106.5C117.5 96 130 78.5 143.8 67.9C157.7 57.3 174.3 48.5 191.1 42.8C207.8 37.1 226.4 34 244.3 33.7C262.1 33.5 280.9 36.1 298.2 41.3C315.5 46.6 332.8 54.8 347.8 65.1C362.8 75.5 377 88.8 388 103.4C399.1 118.1 408.5 135.4 414.3 152.9C420 170.4 421.1 199.2 422.5 208.4Z' },
  { colour: 'var(--logo-green)', pull: 3.41, path: 'M-1.4 208.4C1.6 220.6 7.2 259.3 17 281.8C26.8 304.3 41.4 325.6 57.4 343.2C73.4 360.8 93.1 375.9 113.1 387.2C133 398.6 155.5 406.7 177.2 411.3C198.9 416 221.9 417.1 243.3 415.2C264.7 413.2 286.4 407.8 305.8 399.7C325.1 391.7 343.8 380.3 359.5 367.1C375.1 353.8 390.7 333.8 399.4 320.3C408.2 306.8 410 291.7 412.1 285.9C408.4 290.6 400.5 302.4 390 313.6C379.5 324.7 364.2 342.4 348.9 352.7C333.5 363.1 315.4 370.8 297.7 375.6C280.1 380.4 261 382.3 243.1 381.6C225.1 380.9 206.7 377.4 189.8 371.7C173 365.9 156.3 357.5 141.9 347.2C127.5 336.8 113.9 323.9 103.4 309.6C92.8 295.4 83.8 278.5 78.7 261.7C73.6 244.8 73.6 217.3 72.6 208.4Z' },
]

// The angles of one spin, as a weight on a spring would turn: it gathers speed, coasts, slows
// by itself and settles. Worked out once, so the browser can play it back smoothly.
function spin(pull) {
  const frames = []
  const step = 1 / 600
  const goal = TURNS * 360
  let angle = 0
  let speed = 0
  for (let i = 0; i <= EVERY / step; i++) {
    if (i % 15 === 0) frames.push(angle)
    const t = Math.min((i * step) / GATHER, 1)
    speed += (pull ** 2 * (goal * t * t * (3 - 2 * t) - angle) - 2 * DAMPING * pull * speed) * step
    angle += speed * step
  }
  // Whatever is left of the last tiny movement, spread over the spin so that it ends in place.
  const left = goal - frames.at(-1)
  return frames.map((value, i) => ({ transform: `rotate(${(value + left * (i / (frames.length - 1)) ** 4).toFixed(2)}deg)` }))
}

// The logo's two arcs, turning flat around the eye, narrow end first.
export default function LogoArcs() {
  const ref = useRef(null)

  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const spins = [...ref.current.children].map((arc, i) => {
      const animation = arc.animate(spin(ARCS[i].pull), { duration: EVERY * 1000, delay: FIRST * 1000, iterations: Infinity })
      animation.pause()
      return animation
    })
    const observer = new IntersectionObserver(([entry]) => {
      spins.forEach((animation) => (entry.isIntersecting ? animation.play() : animation.pause()))
    })
    observer.observe(ref.current)
    return () => {
      observer.disconnect()
      spins.forEach((animation) => animation.cancel())
    }
  }, [])

  return (
    <span className="footer-arcs" ref={ref}>
      {ARCS.map(({ colour, path }) => (
        <svg viewBox="0 0 494 417" key={colour}><path fill={colour} d={path} /></svg>
      ))}
    </span>
  )
}
