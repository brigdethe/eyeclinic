import { useRef } from 'react'
import { pexels } from '../../photos.js'
import useSeen from '../../useSeen.js'
import Action from '../Action/Action.jsx'
import './Feature.css'

const WIDTHS = [600, 1000, 1600]

// A photo, the client's own (`src`) or from Pexels (`id`), beside a panel of words, with three facts at the panel's foot. `flip` puts the
// photo on the right where they sit side by side. On phones it is all one card: the heading,
// the photo, then the rest, short enough to fit on one screen.
export default function Feature({ title, text, short = text, action, facts, photo, flip }) {
  const ref = useRef(null)
  useSeen(ref)

  return (
    <div className="feature" data-flip={flip || undefined} ref={ref}>
      <img
        className="feature-photo"
        src={photo.src ?? pexels(photo.id, 1000)}
        srcSet={photo.src ? undefined : WIDTHS.map((width) => `${pexels(photo.id, width)} ${width}w`).join(', ')}
        sizes="(min-width: 768px) 45vw, 94vw"
        alt={photo.alt}
        style={{ objectPosition: photo.focus }}
        loading="lazy"
        decoding="async"
      />
      <div className="feature-panel" data-on="pale">
        <div className="feature-words">
          <h2>{title}</h2>
          <p><Words text={text} short={short} /></p>
          {action && <Action href={action.href}>{action.label}</Action>}
        </div>
        <dl className="feature-facts">
          {facts.map(({ value, ...words }) => (
            <div key={value}>
              <dt>{value}</dt>
              <dd><Words {...words} /></dd>
            </div>
          ))}
        </dl>
      </div>
    </div>
  )
}

// Full wording from tablets up, and a shorter version on phones.
function Words({ text, short = text }) {
  return (
    <>
      <span className="feature-full">{text}</span>
      <span className="feature-short">{short}</span>
    </>
  )
}
