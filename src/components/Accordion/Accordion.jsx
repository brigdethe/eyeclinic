import { useId, useState } from 'react'
import EyeToggle from '../EyeToggle/EyeToggle.jsx'
import FocusText from '../FocusText/FocusText.jsx'
import Button from '../Button/Button.jsx'
import './Accordion.css'

// Rows of `{ title, details }` that open to say more. The first starts open, which shows that
// the rest can be opened too, and any number can be open at once, so nothing jumps.
// `focus` lets useFocusOnRise sharpen the titles as they rise.
// Rich rows may supply `meta`, `content` and two `toggleLabels` (closed, open),
// as the careers listing does. Ordinary questions keep their text and eye toggle.
export default function Accordion({ items, focus }) {
  return (
    <ul className="accordion">
      {items.map((item, i) => <Row key={item.title} {...item} focus={focus} startOpen={i === 0} />)}
    </ul>
  )
}

function Row({ title, details, content, meta, toggleLabels, focus, startOpen }) {
  const [open, setOpen] = useState(startOpen)
  const id = useId()

  return (
    <li>
      <h3>
        <button type="button" aria-expanded={open} aria-controls={id} onClick={() => setOpen(!open)}>
          {meta ? (
            <span className="accordion-heading">
              <span>{title}</span>
              <span className="accordion-meta">{meta}</span>
            </span>
          ) : focus ? <FocusText>{title}</FocusText> : <span>{title}</span>}
          {toggleLabels ? (
            <Button as="span" className="button">{toggleLabels[open ? 1 : 0]}</Button>
          ) : <EyeToggle className={focus ? 'focus-mark' : ''} shut={open} />}
        </button>
      </h3>
      <div className="accordion-details" id={id} data-open={open || undefined} inert={!open}>
        {content ? <div className="accordion-content">{content}</div> : <p>{details}</p>}
      </div>
    </li>
  )
}
