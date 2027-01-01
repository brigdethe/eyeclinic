import { useEffect, useId, useRef, useState } from 'react'
import Calendar from './Calendar.jsx'
import { inWords } from './booking.js'

const MARK = 180 // A moment to see the day marked before the calendar closes.
const EDGE = 16 // The space kept under an open calendar.

// A field that shows the chosen day, with the calendar in a panel that unrolls under it, as the
// menu does. `onPress` is for a press on a day, which the arrow keys do not cause.
export default function DayField({ value, onChoose, onPress, describedBy }) {
  const id = useId()
  const ref = useRef(null)
  const fieldRef = useRef(null)
  const panelRef = useRef(null)
  const timer = useRef(0)
  const [open, setOpen] = useState(false)

  useEffect(() => () => clearTimeout(timer.current), [])

  // A press outside or the Escape key closes it. If it reaches below the screen, the page follows,
  // also when a longer month makes it taller.
  useEffect(() => {
    if (!open) return
    const follow = () => {
      const below = ref.current.getBoundingClientRect().top + panelRef.current.offsetTop + panelRef.current.offsetHeight + EDGE - window.innerHeight
      if (below > 0) window.scrollBy({ top: below, behavior: 'smooth' })
    }
    const sizes = new ResizeObserver(follow) // It also reports the size it starts with.
    sizes.observe(panelRef.current)
    const onOutside = ({ target }) => { if (!ref.current.contains(target)) setOpen(false) }
    const onKey = ({ key }) => {
      if (key !== 'Escape') return
      setOpen(false)
      fieldRef.current.focus()
    }
    document.addEventListener('pointerdown', onOutside)
    document.addEventListener('keydown', onKey)
    return () => {
      sizes.disconnect()
      document.removeEventListener('pointerdown', onOutside)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  const press = (event) => {
    if (!onPress(event)) return
    clearTimeout(timer.current)
    timer.current = setTimeout(setOpen, MARK, false)
  }

  // The keyboard has moved on to something the panel may cover.
  const onBlur = ({ relatedTarget }) => {
    if (relatedTarget && !ref.current.contains(relatedTarget)) setOpen(false)
  }

  return (
    <div className="book-pick-day" ref={ref} onBlur={onBlur}>
      <button
        className="book-field book-day-field"
        type="button"
        name="day"
        ref={fieldRef}
        aria-expanded={open}
        aria-controls={id}
        aria-describedby={describedBy}
        data-empty={!value || undefined}
        onClick={() => setOpen(!open)}
      >
        {value ? inWords(value) : 'Select a day'}
        <svg viewBox="0 0 12 8" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
          <path d="m1 1.25 5 5 5-5" />
        </svg>
      </button>
      <div className="book-panel" data-on="pale" id={id} ref={panelRef} data-open={open} inert={!open}>
        <div>
          <Calendar value={value} onChoose={onChoose} onPress={press} describedBy={describedBy} />
        </div>
      </div>
    </div>
  )
}
