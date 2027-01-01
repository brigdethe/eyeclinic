import { useEffect, useState } from 'react'

const REVEAL_TIME = 1700 // As on the home page. Longer than anything in PageHero.css.
const FONT_WAIT = 800 // Never hold the headline back longer than this.

// The home page's phases without its preloader: 'swap', waiting for the font, then 'reveal', the
// headline entering, then 'done'.
export default function usePhase() {
  const [phase, setPhase] = useState('swap')

  useEffect(() => {
    let timer = 0
    let cancelled = false
    Promise.race([
      document.fonts.load('400 16px Haffer'),
      new Promise((done) => setTimeout(done, FONT_WAIT)),
    ]).catch(() => {}).then(() => {
      if (cancelled) return
      setPhase('reveal')
      timer = setTimeout(setPhase, REVEAL_TIME, 'done')
    })
    return () => {
      cancelled = true
      clearTimeout(timer)
    }
  }, [])

  return phase
}
