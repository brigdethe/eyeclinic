import DrawnEye from '../Eyeball/DrawnEye.jsx'
import './EyeToggle.css'

// The sign on an accordion row: the drawn eye, open and looking left at the row's words
// while there is more to see, and shut once the row is open. The row's button around it
// says the same to screen readers with `aria-expanded`.
export default function EyeToggle({ shut, className = '' }) {
  return (
    <span className={`eye-toggle ${className}`} data-shut={shut || undefined} aria-hidden="true">
      <span className="eye-toggle-open"><DrawnEye outline={14} /></span>
      <svg className="eye-toggle-shut" viewBox="-100 -100 200 200" fill="none" stroke="currentColor" strokeWidth="14" strokeLinecap="round">
        <path d="M-88 -26Q0 52 88 -26M-55 7L-73 35M0 14V48M55 7L73 35" />
      </svg>
    </span>
  )
}
