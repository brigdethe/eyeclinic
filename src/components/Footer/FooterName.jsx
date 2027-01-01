import { useEffect, useRef, useState } from 'react'
import Eyeball from '../Eyeball/Eyeball.jsx'
import useSeen from '../../useSeen.js'
import LogoArcs from './LogoArcs.jsx'

const nothing = () => {}

// The clinic's name as wide as the page, laid out like its logo, with the 3D eye as the O
// and the logo's own two arcs turning around it on Home. Other pages use a plain O.
export default function FooterName({ eye = true }) {
  const ref = useRef(null)
  const eyeRef = useRef(null)
  const tilt = useRef(0)
  const [near, setNear] = useState(false)
  useSeen(ref, '8%')

  // The eye is heavy to set up, so it waits until the visitor is a screen away.
  useEffect(() => {
    if (!eye) return
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return
      setNear(true)
      observer.disconnect()
    }, { rootMargin: '100%' })
    observer.observe(ref.current)
    return () => observer.disconnect()
  }, [eye])

  return (
    <div className="footer-name" role="img" aria-label="Kountry Eyecare" ref={ref}>
      <div className="footer-name-lines">
        <div className="footer-kountry">
          <span>K</span>
          <span className={eye ? 'footer-eye' : 'footer-eye footer-eye-static'}>
            {eye ? (
              <>
                <LogoArcs />
                <Eyeball ref={eyeRef} start={near} awake tilt={tilt} onSettled={nothing} />
              </>
            ) : 'O'}
          </span>
          <span>UNTRY</span>
        </div>
        <div className="footer-eyecare">
          {[...'EYECARE'].map((letter, i) => <span key={i}>{letter}</span>)}
        </div>
      </div>
    </div>
  )
}
