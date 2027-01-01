import { useId, useRef } from 'react'
import useSeen from '../../useSeen.js'
import Action from '../Action/Action.jsx'

// A section of a page: a heading, an optional line or two and button, then `children`, which
// stand 'beside' the heading from tablets up, or 'under' it.
export default function PageSection({ id, title, text, action, layout = 'under', children }) {
  const ref = useRef(null)
  const titleId = useId()
  useSeen(ref)

  return (
    <section className="page-section" id={id} aria-labelledby={titleId} data-nav="pale" data-on="pale" data-layout={layout} ref={ref}>
      <div className="page-section-header">
        <h2 id={titleId}>{title}</h2>
        {text && <p>{text}</p>}
        {action && <Action href={action.href}>{action.label}</Action>}
      </div>
      {children}
    </section>
  )
}
