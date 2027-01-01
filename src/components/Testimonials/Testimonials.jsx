import Button from '../Button/Button.jsx'
import { useEffect, useRef, useState } from 'react'
import { BOOK } from '../../links.js'
import useSeen from '../../useSeen.js'
import DrawnEye from '../Eyeball/DrawnEye.jsx'
import REVIEWS from './reviews.js'
import './Testimonials.css'

const EVERY = 6 // Seconds each review stays before the next one comes.
const REST = 15 // Seconds to leave the visitor in charge after they move the reviews themselves.

// How far the row scrolls to bring a review into view.
const placeOf = (quotes, i) => quotes.children[i].offsetLeft - quotes.children[0].offsetLeft
const takeOver = (restUntil) => { restUntil.current = performance.now() + REST * 1000 }

// What patients say: a large heading beside one review at a time. The reviews scroll along by
// themselves until the visitor swipes them or presses a name, and the eye on the line glides
// with them. It looks the way it is going, then down at the name of the person being read.
export default function Testimonials() {
  const ref = useRef(null)
  const quotesRef = useRef(null)
  const namesRef = useRef(null)
  const visitsRef = useRef(null)
  const touching = useRef(false)
  const restUntil = useRef(0)
  const [active, setActive] = useState(0)
  useSeen(ref)

  // The eye follows the scroll itself, so it moves with a finger as well as with a press.
  useEffect(() => {
    const quotes = quotesRef.current
    const names = namesRef.current
    let last = 0
    const follow = () => {
      const middles = [...names.children].map((name) => name.offsetLeft + name.offsetWidth / 2)
      const at = Math.min(Math.max(quotes.scrollLeft / placeOf(quotes, 1), 0), middles.length - 1)
      const before = Math.floor(at)
      const after = Math.min(before + 1, middles.length - 1)
      const way = at === last ? 0 : Math.sign(at - last)
      last = at
      const eye = names.parentElement.style
      eye.setProperty('--eye', `${middles[before] + (middles[after] - middles[before]) * (at - before)}px`)
      eye.setProperty('--look', (way * Math.sin(Math.PI * (at - before))).toFixed(3))
      setActive(Math.round(at))
    }
    // The names have different widths, which change with the screen and as the font arrives.
    const measure = () => {
      // What each came for starts under their own name, or ends at the edge if it is too long.
      ;[...visitsRef.current.children].forEach((visit, i) => {
        visit.style.left = `${Math.min(names.children[i].offsetLeft, names.offsetWidth - visit.offsetWidth)}px`
      })
      follow()
    }
    measure()
    const observer = new ResizeObserver(measure)
    ;[quotes, ...names.children].forEach((element) => observer.observe(element))
    const onScroll = () => {
      if (touching.current) takeOver(restUntil)
      follow()
    }
    quotes.addEventListener('scroll', onScroll, { passive: true })
    return () => {
      observer.disconnect()
      quotes.removeEventListener('scroll', onScroll)
    }
  }, [])

  const show = (i) => {
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches
    quotesRef.current.scrollTo({ left: placeOf(quotesRef.current, i), behavior: calm ? 'auto' : 'smooth' })
  }

  // The next review, after a while. Not while the section is off screen, being pointed at or
  // tabbed through, nor for a visitor who prefers less movement.
  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
    let onScreen = false
    let read = 0 // Seconds this review has been there to read.
    const observer = new IntersectionObserver(([entry]) => { onScreen = entry.isIntersecting }, { threshold: 0.6 })
    observer.observe(quotesRef.current)
    const timer = setInterval(() => {
      const busy = quotesRef.current.parentElement.matches(':hover, :has(:focus-visible)')
      if (!onScreen || document.hidden || busy || performance.now() < restUntil.current) return
      read += 0.25
      if (read < EVERY) return
      read = 0
      show((active + 1) % REVIEWS.length)
    }, 250)
    return () => {
      observer.disconnect()
      clearInterval(timer)
    }
  }, [active])

  return (
    <section className="testimonials" id="reviews" aria-labelledby="testimonials-title" data-nav="pale" ref={ref}>
      <div className="testimonials-title" data-on="pale">
        <h2 id="testimonials-title">What our<br />patients say</h2>
        <Button className="button button-large" href={BOOK}>Book Appointment</Button>
      </div>
      <div className="testimonials-reviews">
        <div
          className="testimonials-quotes"
          ref={quotesRef}
          onTouchStart={() => { touching.current = true }}
          onTouchEnd={() => { touching.current = false }}
          onTouchCancel={() => { touching.current = false }}
        >
          {REVIEWS.map(({ quote, first }) => <blockquote key={first}>{quote}</blockquote>)}
        </div>
        <div className="testimonials-line">
          <span className="testimonials-eye"><DrawnEye outline={12} /></span>
        </div>
        <div className="testimonials-names" ref={namesRef}>
          {REVIEWS.map(({ first, last }, i) => (
            <button key={first} type="button" aria-label={`${first} ${last}`} aria-pressed={i === active} onClick={() => { takeOver(restUntil); show(i) }}>
              {first}<span> {last}</span>
            </button>
          ))}
        </div>
        <div className="testimonials-stack" ref={visitsRef}>
          {REVIEWS.map(({ first, visit }, i) => (
            <p key={first} data-active={i === active} aria-hidden={i !== active}>{visit}</p>
          ))}
        </div>
      </div>
    </section>
  )
}
