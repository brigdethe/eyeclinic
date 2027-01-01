import { useEffect, useRef } from 'react'

const clamp = (n) => Math.min(Math.max(n, 0), 1)
const TURN_OVER = 0.7 // How much of a screen the docked eye rises while it turns from up to down.
const GLIDE = 5 // How quickly the movement catches up with the scroll. Lower is softer.

// Drives everything the hero does on scroll from one number, 0 at the top and 1 when the
// eye reaches its dock across the hero's end. The distances in Hero.css are set here too.
// The 3D eye reads the returned `tilt` ref: from 0, its own gaze, to -1, looking up, as it
// docks, then to 1, looking down, as the page carries it up the screen.
// The returned `eye` ref is for the waves: the eye's place in the headline, from the
// hero's top left, its radius, and the height of the first screen.
// Everything eases after the real scroll position, so mouse wheel steps cause no jumps, and
// is measured in the small screen height (svh), so a phone's toolbar causes none either.
export default function useHeroScroll(heroRef) {
  const tilt = useRef(0)
  const eyePlace = useRef({ x: 0, y: 0, radius: 1, screen: 1 })

  useEffect(() => {
    const hero = heroRef.current
    const stage = hero.querySelector('.hero-stage')
    const eye = hero.querySelector('.hero-eye')
    const head = hero.querySelector('.hero-head')
    const slot = head.querySelector('.hero-eye-slot')
    const headButtons = head.querySelector('.hero-buttons')
    const statement = hero.querySelector('.hero-statement')
    const words = [...statement.querySelectorAll('.focus-word')]
    const link = statement.querySelector('p a')
    const statementButtons = statement.querySelector('.hero-buttons')
    const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)')
    let layout
    let progress = 0
    let past = 0 // How far the docked eye has risen, 0 to 1.
    let frame = 0
    let last = 0

    const measure = () => {
      const place = slot.getBoundingClientRect()
      const box = head.getBoundingClientRect() // Moves with the slot, so scrolling cancels out.
      const eyeX = place.left + place.width / 2 - box.left - box.width / 2
      const screen = stage.offsetHeight
      const range = hero.offsetHeight - screen
      const eyeStart = head.offsetTop + place.top + place.height / 2 - box.top
      hero.style.setProperty('--eye-x', `${eyeX.toFixed(1)}px`)
      eyePlace.current = { x: hero.clientWidth / 2 + eyeX, y: eyeStart, radius: eye.offsetHeight * 0.45, screen }
      layout = {
        screen,
        range,
        eyeStart,
        travel: screen + eye.offsetHeight * 0.15 - eyeStart,
        headEnd: head.offsetTop + headButtons.offsetTop + headButtons.offsetHeight + 8,
        statementMiddle: statement.offsetTop + statement.offsetHeight / 2,
        places: words.map((word) => ({
          x: word.offsetLeft / statement.offsetWidth,
          y: statement.offsetTop + word.offsetTop + word.offsetHeight / 2,
        })),
      }
      start()
    }

    const draw = (now) => {
      // A slowed-down page can report a time before the last one, so never go backwards.
      const seconds = Math.min(Math.max(now - last, 0) / 1000, 0.05)
      const ease = reducedMotion.matches ? 1 : 1 - Math.exp(-seconds * GLIDE)
      last = now
      const { screen, range, eyeStart, travel } = layout
      const goal = clamp(window.scrollY / range)
      const goalPast = clamp((window.scrollY - range) / (screen * TURN_OVER))
      const settled = Math.abs(goal - progress) < 0.0005 && Math.abs(goalPast - past) < 0.0005
      progress = settled ? goal : progress + (goal - progress) * ease
      past = settled ? goalPast : past + (goalPast - past) * ease
      tilt.current = past * past * (3 - 2 * past) * 2 - progress

      const p = progress
      const rise = layout.statementMiddle - range - screen / 2
      hero.style.setProperty('--p', p.toFixed(4))
      hero.style.setProperty('--leave', `${Math.max(layout.headEnd - range, 0).toFixed(1)}px`)
      hero.style.setProperty('--rise', `${rise.toFixed(1)}px`)

      // Each line sharpens as it rises past the eye, as if the eye were the lens.
      const eyeY = eyeStart + travel * p
      layout.places.forEach(({ x, y }, i) => {
        const above = eyeY - (y - (range + rise) * p) - x * screen * 0.04
        const t = clamp(above / (screen * 0.13))
        words[i].style.setProperty('--focus', (t * t * (3 - 2 * t)).toFixed(3))
      })
      // The link's underline and the buttons keep pace with the last word.
      const focus = words.at(-1).style.getPropertyValue('--focus')
      link.style.setProperty('--focus', focus)
      statementButtons.style.setProperty('--focus', focus)
      frame = settled ? 0 : requestAnimationFrame(draw)
    }
    const start = () => {
      if (frame) return
      last = performance.now()
      frame = requestAnimationFrame(draw)
    }

    const observer = new ResizeObserver(measure)
    observer.observe(hero)
    observer.observe(statement)
    observer.observe(slot)
    // The words change width when the font arrives, which moves the eye's place.
    head.querySelectorAll('.hero-word').forEach((word) => observer.observe(word))
    measure()
    document.fonts.ready.then(() => { if (heroRef.current) measure() })
    window.addEventListener('scroll', start, { passive: true })
    return () => {
      observer.disconnect()
      window.removeEventListener('scroll', start)
      cancelAnimationFrame(frame)
    }
  }, [heroRef])

  return { tilt, eye: eyePlace }
}
