import { useEffect, useId, useRef } from 'react'
import { mountInteractiveEye } from './mountInteractiveEye.js'
import './InteractiveEye.css'

// Kept separate from the hero/preloader eye. Import and render only when needed.
export default function InteractiveEye({ href = 'mailto:', className = '' }) {
  const root = useRef(null)
  const clipId = useId()

  useEffect(() => mountInteractiveEye(root.current), [])

  return (
    <span ref={root} className={`interactive-eye ${className}`} data-active="false">
      <svg className="interactive-eye__drawing" viewBox="0 0 200 200" fill="none" aria-hidden="true">
        <defs>
          <clipPath id={clipId}>
            <path data-eye-clip d="M50 110 C72 65 128 65 150 110 C128 155 72 155 50 110 Z" />
          </clipPath>
        </defs>
        <g data-eye-art>
          <g data-eye-rays transform="translate(0 10)" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round">
            <path d="M49 80 42 76 M62 65 54 56 M79 54 75 42 M100 50 100 32 M121 54 125 42 M138 65 146 56 M151 80 158 76" />
          </g>
          <g clipPath={`url(#${clipId})`}>
            <g data-eye-gaze>
              <circle cx="100" cy="110" r="29" stroke="currentColor" strokeWidth="1.5" />
              <circle cx="100" cy="110" r="20" fill="currentColor" />
            </g>
          </g>
          <path data-eye-lid d="M50 110 C72 65 128 65 150 110 C128 155 72 155 50 110 Z" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
          <circle data-eye-dot cx="100" cy="158" r="2.2" fill="currentColor" />
        </g>
      </svg>
      <a className="interactive-eye__contact" href={href} aria-label="Get in touch">
        <span className="interactive-eye__label">GET IN TOUCH</span>
      </a>
    </span>
  )
}
