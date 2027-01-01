import { useRef } from 'react'
import useSeen from '../../useSeen.js'
import Action from '../Action/Action.jsx'
import './PhotoSection.css'

// A few words over a photo that drifts as the page scrolls. Keep `title` to two short lines
// and `text` to about 200 letters, or they reach the busy parts of the photo. `upright` is the
// photo for upright screens, or only phones with `phonesOnly`. `tone` is 'dark' for a dark photo,
// so the navbar suits it, and `name` lets the CSS suit one photo.
export default function PhotoSection({ id, title, text, action, photo }) {
  const { name, tone = 'light', alt, wide, widths, sizes, upright, phonesOnly } = photo
  const dark = tone === 'dark'
  const ref = useRef(null)
  useSeen(ref, '35%')

  return (
    <section className="photo-section" id={id} aria-labelledby={`${id}-title`} data-nav={dark ? 'sky' : 'pale'} data-on={dark ? 'sky' : 'pale'} data-photo={name} ref={ref}>
      <picture>
        <source media={`(orientation: portrait)${phonesOnly ? ' and (max-width: 767px)' : ''}`} srcSet={upright} />
        <img
          src={wide(1600)}
          srcSet={widths.map((width) => `${wide(width)} ${width}w`).join(', ')}
          sizes={sizes}
          alt={alt}
          loading="lazy"
          decoding="async"
        />
      </picture>
      <h2 id={`${id}-title`}>{title}</h2>
      <div className="photo-section-details">
        <p>{text}</p>
        <Action href={action.href}>{action.label}</Action>
      </div>
    </section>
  )
}
