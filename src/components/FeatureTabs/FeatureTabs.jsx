import Action from '../Action/Action.jsx'
import { useId, useRef, useState } from 'react'
import useSeen from '../../useSeen.js'
import './FeatureTabs.css'

// Shared overlap, tabs and navigation; each feature supplies its own confirmed copy. A slide can
// have an `action` of its own, and a `backdrop`, a blurred copy of its photo, when none of the photo
// may be cut off or covered, such as a logo. With no photos at all, the card is the panel alone, as
// wide as the room it is given.
export default function FeatureTabs({ id: sectionId, title, label = title, tabLabel = title, slides, action, tone = 'blue', flip = false }) {
  const ref = useRef(null)
  const tabs = useRef([])
  const id = useId()
  const [{ active, previous, direction }, setSlide] = useState({ active: 0, previous: -1, direction: 1 })
  useSeen(ref)

  const select = (index, step = index > active ? 1 : -1) => {
    const next = (index + slides.length) % slides.length
    if (next === active) return
    setSlide({ active: next, previous: active, direction: step })
  }

  const onTabKey = event => {
    let next
    if (event.key === 'ArrowRight') next = (active + 1) % slides.length
    if (event.key === 'ArrowLeft') next = (active + slides.length - 1) % slides.length
    if (event.key === 'Home') next = 0
    if (event.key === 'End') next = slides.length - 1
    if (next === undefined) return
    event.preventDefault()
    select(next, event.key === 'ArrowLeft' ? -1 : 1)
    tabs.current[next]?.focus()
  }

  const plain = !slides.some(slide => slide.src)
  const state = index => index === active ? 'active' : index === previous ? 'leaving' : 'hidden'

  return (
    <section className="feature-tabs" id={sectionId} ref={ref} aria-label={title} data-nav="pale"
      data-tone={tone} data-flip={flip || undefined} data-plain={plain || undefined} style={{ '--slide-direction': direction }}>
      <div className="feature-tabs-stage">
        {!plain && (
          <div className="feature-tabs-photos">
            {slides.map((slide, index) => slide.backdrop ? (
              <span className="feature-tabs-whole" key={slide.tab} data-state={state(index)}>
                <img src={slide.backdrop} alt="" loading="lazy" decoding="async" />
                <img src={slide.src} alt={slide.alt} aria-hidden={active !== index} loading="lazy" decoding="async" />
              </span>
            ) : (
              <img key={slide.tab} src={slide.src} alt={slide.alt} aria-hidden={active !== index}
                style={{ objectPosition: slide.focus }} loading="lazy" decoding="async" data-state={state(index)} />
            ))}
          </div>
        )}
        <div className="feature-tabs-panel" data-on={tone === 'green' ? 'sky' : 'pale'}>
          <div className="feature-tabs-tabs" role="tablist" aria-label={tabLabel} onKeyDown={onTabKey}>
            {slides.map((slide, index) => (
              <button key={slide.tab} type="button" role="tab" id={`${id}-tab-${index}`}
                aria-selected={active === index} aria-controls={`${id}-panel-${index}`}
                tabIndex={active === index ? 0 : -1} ref={node => { tabs.current[index] = node }}
                onClick={() => select(index)}>{slide.tab}</button>
            ))}
          </div>
          <div className="feature-tabs-copy">
            {slides.map((slide, index) => (
              <div className="feature-tabs-slide" key={slide.tab} role="tabpanel" id={`${id}-panel-${index}`}
                aria-labelledby={`${id}-tab-${index}`} aria-hidden={active !== index}
                inert={active !== index} data-state={state(index)} tabIndex={active === index ? 0 : -1}>
                {slide.label !== null && <p className="feature-tabs-label">{slide.label ?? (index === 0 ? label : title)}</p>}
                <h2>{slide.title}</h2>
                <p className="feature-tabs-description">{slide.text}</p>
                <Action href={(slide.action ?? action).href}>{(slide.action ?? action).label}</Action>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}
