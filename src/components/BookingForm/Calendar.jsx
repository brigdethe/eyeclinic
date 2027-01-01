import { useState } from 'react'
import EyeButton from '../EyeButton/EyeButton.jsx'
import { firstDay, inWords, iso, lastDay } from './booking.js'

const WEEK = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']

// One month of days to choose from, which are radio buttons, so the arrow keys work too. `onPress` is
// for a press on a day, which the arrow keys do not cause.
export default function Calendar({ value, onChoose, onPress, describedBy }) {
  const first = firstDay()
  const last = lastDay()
  const [month, setMonth] = useState((value ?? first).slice(0, 7))
  const [turn, setTurn] = useState(0) // Which way the month last changed.
  const start = new Date(`${month}-01T00:00Z`)
  const length = new Date(Date.UTC(start.getUTCFullYear(), start.getUTCMonth() + 1, 0)).getUTCDate()
  const before = (start.getUTCDay() + 6) % 7 // Empty places before the 1st, as weeks start on Monday.
  const days = Array.from({ length }, (_, i) => `${month}-${String(i + 1).padStart(2, '0')}`)

  const move = (by, { currentTarget }) => {
    const to = iso(new Date(Date.UTC(start.getUTCFullYear(), start.getUTCMonth() + by, 1))).slice(0, 7)
    setTurn(by)
    setMonth(to)
    // At either end this button goes out of use, so the focus passes to the other.
    if (to === (by > 0 ? last : first).slice(0, 7)) currentTarget.parentElement.querySelector(`[data-look="${by > 0 ? 'left' : 'right'}"]`).focus()
  }

  return (
    <fieldset className="book-calendar" aria-describedby={describedBy}>
      <legend className="book-hidden">Day</legend>
      <div className="book-month">
        <EyeButton look="left" aria-label="Previous month" disabled={month <= first.slice(0, 7)} onClick={(event) => move(-1, event)}>
          Previous
        </EyeButton>
        <p aria-live="polite">{inWords(`${month}-01`, { month: 'long', year: 'numeric' })}</p>
        <EyeButton look="right" aria-label="Next month" disabled={month >= last.slice(0, 7)} onClick={(event) => move(1, event)}>
          Next
        </EyeButton>
      </div>
      <div className="book-week" aria-hidden="true">
        {WEEK.map((name) => <span key={name}>{name}</span>)}
      </div>
      <div className="book-days" key={month} style={{ '--turn': turn }}>
        {days.map((day, i) => (
          <label className="book-day" key={day} style={i ? undefined : { gridColumnStart: before + 1 }} onClick={onPress}>
            <input
              type="radio"
              name="day"
              value={day}
              checked={day === value}
              disabled={day < first || day > last}
              aria-label={inWords(day)}
              onChange={() => onChoose(day)}
            />
            <span>{i + 1}</span>
          </label>
        ))}
      </div>
    </fieldset>
  )
}
