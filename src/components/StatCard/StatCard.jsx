import { useEffect, useId, useRef } from 'react'
import { mountStatCard } from './mountStatCard.js'
import './StatCard.css'

// A presentational card: hover/focus changes its appearance, never its content.
export default function StatCard({ value, suffix, children, className = '' }) {
  const root = useRef(null)
  const id = useId()

  useEffect(() => mountStatCard(root.current), [])

  return (
    <article ref={root} className={`stat-card ${className}`} tabIndex={0} aria-labelledby={id}>
      <div className="stat-card__surface" aria-hidden="true" />
      <p className="stat-card__value" id={id}>
        {value}{suffix && <>{' '}<span className="stat-card__suffix">{suffix}</span></>}
      </p>
      <div className="stat-card__description">{children}</div>
    </article>
  )
}
