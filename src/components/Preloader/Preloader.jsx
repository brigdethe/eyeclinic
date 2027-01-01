import { useLayoutEffect, useRef } from 'react'
import DrawnEye from '../Eyeball/DrawnEye.jsx'
import './Preloader.css'

// Share of the square eye canvas that the 3D eye's outline spans
// (set by the camera in mountEyeball.js).
const EYE_FILL = 0.901
const FONT_WAIT = 1500

// The O of "kountry" sits exactly on the 3D eye. The dashes make up the
// difference so that both lines are equally wide and centred on the page.
// Preloader.css drives the swap and reveal from the page's `data-phase`.
export default function Preloader({ phase, eyeRef, onShown }) {
  const rootRef = useRef(null)
  const oRef = useRef(null)
  const endRef = useRef(null)

  useLayoutEffect(() => {
    const root = rootRef.current
    const measure = () => {
      const page = root.getBoundingClientRect()
      const eye = eyeRef.current.getBoundingClientRect() // Scaled, but its centre holds.
      const oWidth = oRef.current.offsetWidth
      const eyeX = eye.left + eye.width / 2 - page.left
      const o = oRef.current.getBoundingClientRect()
      const right = eyeX + endRef.current.getBoundingClientRect().right - (o.left + o.width / 2)
      const set = (name, value) => root.style.setProperty(name, value)
      set('--eye-y', `${eye.top + eye.height / 2 - page.top}px`)
      set('--left', `${page.width - right}px`)
      set('--width', `${2 * right - page.width}px`)
      eyeRef.current.style.setProperty(
        '--o-scale',
        oWidth / (eyeRef.current.offsetWidth * EYE_FILL),
      )
    }

    const observer = new ResizeObserver(measure)
    observer.observe(root)
    measure()

    let cancelled = false
    let frame
    const show = () => {
      if (cancelled) return
      measure()
      root.dataset.shown = ''
      // Two frames guarantee the wordmark is on screen before the eye's
      // shaders briefly occupy the main thread.
      frame = requestAnimationFrame(() => { frame = requestAnimationFrame(onShown) })
    }
    const timeout = new Promise((resolve) => setTimeout(resolve, FONT_WAIT))
    Promise.race([document.fonts.load('1em Haffer'), timeout]).then(show, show)

    return () => {
      cancelled = true
      cancelAnimationFrame(frame)
      observer.disconnect()
    }
  }, [eyeRef, onShown])

  // Settle a mid-glance O to face forward, like the 3D eye.
  useLayoutEffect(() => {
    if (phase !== 'swap') return
    for (const animation of oRef.current.getAnimations({ subtree: true })) {
      if (!animation.animationName) continue
      const { target } = animation.effect
      const from = getComputedStyle(target).transform
      animation.cancel()
      const to = getComputedStyle(target).transform
      target.animate({ transform: [from, to] }, { duration: 200, easing: 'ease-out' })
    }
  }, [phase])

  return (
    <div className="preloader" ref={rootRef} aria-hidden="true">
      <div className="preloader-wordmark">
        <div className="preloader-line">
          <span className="preloader-dash preloader-dash-left preloader-exit-left" />
          <span className="preloader-exit-left">k</span>
          <span className="preloader-o" ref={oRef}><DrawnEye /></span>
          <span className="preloader-exit-right" ref={endRef}>untry</span>
        </div>
        <div className="preloader-line">
          <span className="preloader-exit-left">eyecare</span>
          <span className="preloader-dash preloader-dash-right preloader-exit-right" />
        </div>
      </div>
    </div>
  )
}
