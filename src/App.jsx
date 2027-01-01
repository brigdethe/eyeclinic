import { useCallback, useEffect, useRef, useState } from 'react'
import BookingPopup from './components/BookingPopup/BookingPopup.jsx'
import Faq from './components/Faq/Faq.jsx'
import WhyUs from './components/WhyUs/WhyUs.jsx'
import Footer from './components/Footer/Footer.jsx'
import Hero from './components/Hero/Hero.jsx'
import Navbar from './components/Navbar/Navbar.jsx'
import KiddiePhoto from './components/PhotoSection/KiddiePhoto.jsx'
import VisionCarePhoto from './components/PhotoSection/VisionCarePhoto.jsx'
import Prefooter from './components/Prefooter/Prefooter.jsx'
import Preloader from './components/Preloader/Preloader.jsx'
import Services from './components/Services/Services.jsx'
import { SHOW_REVIEWS } from './components/Testimonials/reviews.js'
import Testimonials from './components/Testimonials/Testimonials.jsx'

const MIN_LOADING_TIME = 900 // Long enough to read the name when the eye loads instantly.
const MAX_LOADING_TIME = 6000 // Never hold the page back longer than this.
// These two match the transitions in Preloader.css and index.css.
const SWAP_TIME = 850 // Includes a beat to see the 3D eye in the wordmark.
const REVEAL_TIME = 1700

export default function App() {
  // 'intro' (wordmark appearing) → 'loading' → 'swap' (3D eye replaces the O)
  // → 'reveal' (text leaves, 3D eye expands, headline enters) → 'done'
  const [phase, setPhase] = useState('intro')
  const [eyeSettled, setEyeSettled] = useState(false)
  const eyeRef = useRef(null)
  const shownAt = useRef(0)

  const onShown = useCallback(() => {
    shownAt.current = performance.now()
    setPhase('loading')
  }, [])
  const onEyeSettled = useCallback(() => setEyeSettled(true), [])

  useEffect(() => {
    if (phase === 'intro' || phase === 'done') return
    let next = ['done', REVEAL_TIME]
    if (phase === 'swap') next = ['reveal', SWAP_TIME]
    if (phase === 'loading') {
      const limit = eyeSettled ? MIN_LOADING_TIME : MAX_LOADING_TIME
      next = ['swap', Math.max(0, shownAt.current + limit - performance.now())]
    }
    const timer = setTimeout(setPhase, next[1], next[0])
    return () => clearTimeout(timer)
  }, [phase, eyeSettled])

  return (
    <>
      <Navbar phase={phase} />
      <main aria-label="Kountry" data-phase={phase}>
        <Hero phase={phase} eyeRef={eyeRef} onEyeSettled={onEyeSettled} />
        <Services />
        <WhyUs />
        <VisionCarePhoto />
        <KiddiePhoto />
        {/* Made-up reviews never go live. */}
        {SHOW_REVIEWS && <Testimonials />}
        <Faq />
        <Prefooter />
        {phase !== 'done' && <Preloader phase={phase} eyeRef={eyeRef} onShown={onShown} />}
      </main>
      <Footer />
      {phase === 'done' && <BookingPopup />}
    </>
  )
}
