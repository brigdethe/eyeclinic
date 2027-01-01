import { useEffect, useRef, useState } from 'react'
import { CALL, CALL_OTHER, DIRECTIONS, EMAIL } from '../../contact.js'
import { BOOK, HERE, HOME, PAGES } from '../../links.js'
import { GLASSES } from '../../photos.js'
import Button from '../Button/Button.jsx'
import './Navbar.css'

const atHome = HERE === HOME
const MENU = [['Home', HOME], ...PAGES]
const away = { target: '_blank', rel: 'noreferrer' }

// The letters of an eye test chart. The menu shows it blurred, and again, sharp, inside the lenses.
const CHART = ['EFPTOZLPD', 'LPEDFCZPT', 'PECFDEZOL', 'FELOPZDTC']

function EyeChart({ sharp = false }) {
  return (
    <span className={`menu-chart${sharp ? ' is-sharp' : ''}`} aria-hidden="true">
      {CHART.map((row) => <span key={row}>{[...row].map((letter, i) => <span key={i}>{letter}</span>)}</span>)}
    </span>
  )
}

export default function Navbar({ phase }) {
  const [onSky, setOnSky] = useState(true)
  const [hidden, setHidden] = useState(false)
  const [open, setOpen] = useState(false)
  const navRef = useRef(null)
  const menuButtonRef = useRef(null)

  // All but the Menu button leave on the way down the page and return on the way up. Each needs a deliberate
  // scroll from the last turning point, so small twitches change nothing. The menu closes
  // as the bar leaves.
  useEffect(() => {
    let gone = false
    let turn = window.scrollY
    const onScroll = () => {
      // Clamped, so the bounce at either end of a phone's page does not count.
      const end = document.documentElement.scrollHeight - window.innerHeight
      const y = Math.min(Math.max(window.scrollY, 0), end)
      turn = gone ? Math.max(turn, y) : Math.min(turn, y)
      if (gone ? y > 8 && turn - y < 24 : y - turn < 48) return
      gone = !gone
      turn = y
      setHidden(gone)
      if (gone) setOpen(false)
    }
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  // Match the section behind the bar. Each says what suits it with `data-nav`, and
  // later sections cover earlier ones.
  useEffect(() => {
    const sections = [...document.querySelectorAll('[data-nav]')].reverse()
    const check = () => {
      const bar = navRef.current // offsetTop ignores the slide, so this is its resting place.
      const middle = bar.offsetTop + bar.offsetHeight / 2
      const behind = sections.find((section) => section.getBoundingClientRect().top < middle)
      setOnSky(behind?.dataset.nav !== 'pale')
    }
    check()
    window.addEventListener('scroll', check, { passive: true })
    window.addEventListener('resize', check)
    return () => {
      window.removeEventListener('scroll', check)
      window.removeEventListener('resize', check)
    }
  }, [])

  // A press outside the menu, or the Escape key, closes it.
  useEffect(() => {
    if (!open) return
    const onPress = (event) => { if (!navRef.current.contains(event.target)) setOpen(false) }
    const onKey = (event) => {
      if (event.key !== 'Escape') return
      setOpen(false)
      menuButtonRef.current.focus()
    }
    document.addEventListener('pointerdown', onPress)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('pointerdown', onPress)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  return (
    <header
      className={`navbar${hidden ? ' is-away' : ''}`}
      data-phase={phase}
      data-on={onSky ? 'sky' : 'pale'}
      data-open={open}
      ref={navRef}
    >
      <a className="navbar-logo" href={atHome ? '#top' : HOME}>
        <img src="/kountry-logo-white.png" width="306" height="90" alt="Kountry Eyecare, home" />
        <img src="/kountry-logo.png" width="306" height="90" alt="" />
      </a>
      <div className="navbar-actions">
        <Button className="button navbar-book" href={BOOK}>Book Appointment</Button>
        <Button
          className="button navbar-toggle"
          type="button"
          aria-expanded={open}
          aria-controls="menu"
          aria-label={open ? 'Close the menu' : 'Open the menu'}
          onClick={() => setOpen(!open)}
          ref={menuButtonRef}
        >
          <span>Menu</span>
          <span>Close</span>
        </Button>
      </div>
      <div className="menu" id="menu" inert={!open}>
        <div className="menu-roll">
          <nav aria-label="Main">
            <ul>
              {MENU.map(([label, href], i) => (
                <li key={href} style={{ '--i': i }}>
                  <a href={href} aria-current={HERE === href ? 'page' : undefined} onClick={() => setOpen(false)}>
                    <span className="menu-number">0{i + 1}.</span>
                    <span className="menu-label">{label}</span>
                  </a>
                </li>
              ))}
            </ul>
          </nav>
          <div className="menu-info">
            <EyeChart />
            <span className="menu-lenses"><EyeChart sharp /></span>
            <img className="menu-glasses" src={GLASSES} width="1100" height="450" alt="" decoding="async" fetchPriority="low" />
            <div className="menu-contacts">
              <a href={CALL} aria-label="Call 0548481866">0548481866</a>
              <a href={CALL_OTHER} aria-label="Call 0548503833">0548503833</a>
              <a href={EMAIL}>Email</a>
              <a href={DIRECTIONS} {...away}>Location</a>
            </div>
          </div>
        </div>
      </div>
    </header>
  )
}
