import { Fragment, useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import Action from '../Action/Action.jsx'
import Eyeball from '../Eyeball/Eyeball.jsx'
import HeroWaves from '../Hero/HeroWaves.jsx'
import './PageHero.css'

const TURN_OVER = 0.7 // How much of a screen the page scrolls while the eye turns from up to down.
const GLIDE = 5 // How quickly it catches up with the scroll. Both are the home page's.
const UP = -0.55 // It looks up at the words, but still follows the cursor.

// The home page's hero in one screen: the same green sky, waves, headline, buttons and 3D eye,
// which sits in its dock across the border from the start and looks up at the words.
// `title` is a list of lines, each a list of pieces: upright screens put every piece on a line
// of its own. Keep pieces to about 13 letters and lines to about 19.
// `actions` are one or two `{ label, href }`. `glasses` is what stands
// in the eye's place instead of it, if anything: a function that is given what to call once it has
// loaded. Inner pages have no 3D eye; retain the measured dock for the waves.
export default function PageHero({ title, text, actions, glasses, eye = false, phase }) {
  const heroRef = useRef(null)
  const titleRef = useRef(null)
  const eyeRef = useRef(null)
  const tilt = useRef(UP)
  const place = useRef({ x: 0, y: 0, radius: 1, screen: 1 }) // Where the waves narrow: behind the title.
  const [eyeReady, setEyeReady] = useState(false)
  const onSettled = useCallback(() => setEyeReady(true), [])
  const shown = phase === 'reveal' || phase === 'done'

  useLayoutEffect(() => {
    const measure = () => {
      const hero = heroRef.current
      const box = titleRef.current.getBoundingClientRect()
      place.current = {
        x: hero.clientWidth / 2,
        y: box.top + box.height / 2 - hero.getBoundingClientRect().top,
        radius: eyeRef.current.offsetHeight * 0.45,
        screen: hero.offsetHeight,
      }
    }
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(heroRef.current)
    observer.observe(titleRef.current)
    return () => observer.disconnect()
  }, [])

  // A phone's address bar may be hidden when the page opens, and then 100svh is less than the screen
  // and what is docked at the hero's end would stand in full view. So the hero takes the height there
  // is at that moment. It changes only with the phone's width, never as the bar comes and goes.
  useLayoutEffect(() => {
    if (!matchMedia('(pointer: coarse)').matches) return
    let width = 0
    const fit = () => {
      if (window.innerWidth === width) return
      width = window.innerWidth
      heroRef.current.style.setProperty('--screen', `${window.innerHeight}px`)
    }
    fit()
    window.addEventListener('resize', fit)
    return () => window.removeEventListener('resize', fit)
  }, [])

  // The eye looks up at the words, then down at the page as it is carried up the screen.
  useEffect(() => {
    if (!eye) return
    const still = matchMedia('(prefers-reduced-motion: reduce)')
    let frame = 0
    let last = 0
    const draw = (now) => {
      const seconds = Math.min(Math.max(now - last, 0) / 1000, 0.05)
      last = now
      const t = Math.min(Math.max(window.scrollY / (window.innerHeight * TURN_OVER), 0), 1)
      const goal = UP + (1 - UP) * t * t * (3 - 2 * t)
      const settled = Math.abs(goal - tilt.current) < 0.001
      tilt.current = settled ? goal : tilt.current + (goal - tilt.current) * (still.matches ? 1 : 1 - Math.exp(-seconds * GLIDE))
      frame = settled ? 0 : requestAnimationFrame(draw)
    }
    const start = () => {
      if (frame) return
      last = performance.now()
      frame = requestAnimationFrame(draw)
    }
    window.addEventListener('scroll', start, { passive: true })
    return () => {
      window.removeEventListener('scroll', start)
      cancelAnimationFrame(frame)
    }
  }, [eye])

  let count = 0
  return (
    <section className="page-hero" aria-label="Introduction" data-nav="sky" ref={heroRef}>
      <div className="sky sky-green" />
      <HeroWaves eye={place} awake={shown} />
      <div className="page-hero-words">
        <h1 className="hero-title" ref={titleRef}>
          {title.map((line, i) => (
            <Fragment key={i}>
              {i > 0 && <>{' '}<br /></>}
              {line.map((piece, j) => (
                <Fragment key={piece}>
                  {j > 0 && <>{' '}<br className="upright-break" /></>}
                  <span className="hero-word wide-below upright-below" style={{ '--delay': `${0.1 + count++ * 0.08}s` }}>
                    <span>{piece}</span>
                  </span>
                </Fragment>
              ))}
            </Fragment>
          ))}
        </h1>
        <p>{text}</p>
        <div className="page-hero-buttons">
          {actions.map(({ label, href }) => <Action key={label} href={href}>{label}</Action>)}
        </div>
      </div>
      {glasses ? (
        <div className="page-hero-glasses" ref={eyeRef} data-ready={(shown && eyeReady) || undefined}>
          {glasses(onSettled)}
        </div>
      ) : eye ? (
        <div className="page-hero-eye" data-ready={eyeReady || undefined}>
          <Eyeball ref={eyeRef} start={shown} awake={shown && eyeReady} tilt={tilt} onSettled={onSettled} />
        </div>
      ) : (
        <span className="page-hero-eye" ref={eyeRef} aria-hidden="true" />
      )}
    </section>
  )
}
