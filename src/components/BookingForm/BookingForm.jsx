import Button from '../Button/Button.jsx'
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import EyeButton from '../EyeButton/EyeButton.jsx'
import LensWaves from '../LensWaves/LensWaves.jsx'
import useSeen from '../../useSeen.js'
import DayField from './DayField.jsx'
import { check, inWords, isOver, LAST_STEP, nextStep, requestLink, serviceName, SERVICES, TIMES } from './booking.js'
import './BookingForm.css'

const TITLES = ['Choose a service', 'Choose a day', 'Choose a time', 'Enter your details', 'Check your request']
const DETAILS = 3 // Until this step, a press on a choice is enough to move on.
const LEAVE = 240 // How long a step takes to leave. As in BookingForm.css.
const NOTICE = 380 // A moment to see the choice filled in before the next step.
const CLOSE = 620 // The same for a day, while its calendar closes.
const NAVBAR = 56 // Where the Menu button ends.

// A link such as /contact/?for=eye-test#book has already chosen the service, and can come with a note, which
// the visitor sees and can change.
const link = new URLSearchParams(window.location.search)
const asked = link.get('for')
const note = (link.get('note') ?? '').slice(0, 500)
const START = { service: serviceName(asked) ? asked : null, day: null, time: null, name: '', phone: '', note }

const two = (number) => String(number).padStart(2, '0')
const shortDay = (day) => inWords(day, { weekday: 'short', day: 'numeric', month: 'short' })

// The whole of booking, on one card of the green sky with white waves: one question at a
// time, and a press on a service, a day or a time leads to the next. Nothing is sent or kept: see requestLink.
export default function BookingForm() {
  const sectionRef = useRef(null)
  useSeen(sectionRef)
  const [answers, setAnswers] = useState(START)
  const [step, setStep] = useState(() => nextStep(START))
  const [way, setWay] = useState(1) // 1 onwards, -1 back.
  const [leaving, setLeaving] = useState(false)
  const [errors, setErrors] = useState({})
  const [opened, setOpened] = useState(false) // Once WhatsApp has been opened.
  const formRef = useRef(null)
  const headingRef = useRef(null)
  const moved = useRef(false)
  const timer = useRef(0)
  const latest = useRef({ answers, step })

  useEffect(() => {
    latest.current = { answers, step }
  }, [answers, step])

  const show = useCallback((to) => {
    clearTimeout(timer.current)
    if (to === latest.current.step) {
      setLeaving(false) // Called back before it had left.
      return
    }
    setWay(to > latest.current.step ? 1 : -1)
    setErrors({})
    setOpened(false)
    setLeaving(true)
    timer.current = setTimeout(() => {
      moved.current = true
      setStep(to)
      setLeaving(false)
    }, LEAVE)
  }, [])

  // Each step is a place in the browser's history, so a phone's back button goes back one step.
  const go = (to) => {
    if (leaving) return
    window.history.pushState({ step: to }, '')
    show(to)
  }

  useEffect(() => {
    window.history.replaceState({ step: latest.current.step }, '')
    const onPop = ({ state }) => {
      if (state?.step === undefined) { // A link to a section of the page, which keeps the step.
        window.history.replaceState({ step: latest.current.step }, '')
        return
      }
      show(Math.min(state.step, nextStep(latest.current.answers)))
    }
    window.addEventListener('popstate', onPop)
    return () => {
      window.removeEventListener('popstate', onPop)
      clearTimeout(timer.current)
    }
  }, [show])

  // Back to the card's top, if it has gone off the screen or under the navbar.
  const toTop = () => {
    const card = formRef.current.parentElement
    if (card.getBoundingClientRect().top < NAVBAR - 1) card.scrollIntoView({ behavior: 'instant' })
  }

  // A new step is seen from its top, and its heading is read out.
  useLayoutEffect(() => {
    if (!moved.current) return
    toTop()
    headingRef.current.focus({ preventScroll: true })
  }, [step])

  const answer = (changes) => {
    setAnswers((old) => ({ ...old, ...changes }))
    setErrors((old) => Object.fromEntries(Object.entries(old).filter(([name]) => !(name in changes))))
    setOpened(false)
  }

  // A press on a choice moves on, even if it was made before. The label also passes its press to its
  // radio button, and the arrow keys press that alone, so only a press on the label itself counts.
  // Says whether it did.
  const press = ({ target, currentTarget }) => {
    if (leaving || target === currentTarget.control || currentTarget.control.disabled) return false
    clearTimeout(timer.current)
    timer.current = setTimeout(() => go(nextStep(latest.current.answers, step + 1)), currentTarget.control.name === 'day' ? CLOSE : NOTICE)
    return true
  }

  const chooseDay = (day) => answer(isOver(answers.time, day) ? { day, time: null } : { day })

  const submit = (event) => {
    event.preventDefault()
    if (leaving) return
    if (step === LAST_STEP) {
      const late = nextStep(answers) // The chosen hour may have passed while the page was open.
      if (late < LAST_STEP) {
        go(late)
        return
      }
      window.open(requestLink(answers), '_blank', 'noopener,noreferrer')
      setOpened(true)
      toTop() // To what is left to do.
      return
    }
    const found = check(step, answers)
    setErrors(found)
    const [first] = Object.keys(found)
    if (first) formRef.current.querySelector(`[name="${first}"]:enabled`).focus()
    else go(nextStep(answers, step + 1))
  }

  const error = (name) => errors[name] && <p className="book-error" id={`book-${name}-error`}>{errors[name]}</p>
  const describedBy = (name) => (errors[name] ? `book-${name}-error` : undefined)
  const field = (name) => ({
    id: `book-${name}`,
    name,
    className: 'book-field',
    value: answers[name],
    onChange: ({ target }) => answer({ [name]: target.value }),
    'aria-invalid': errors[name] ? true : undefined,
    'aria-describedby': describedBy(name),
  })

  // The answers so far. Each leads back to its question. The last step shows them all itself.
  const picks = step === LAST_STEP ? [] : [
    step > 0 && answers.service && [serviceName(answers.service), 0, 'service'],
    step > 1 && answers.day && [shortDay(answers.day), 1, 'day'],
    step > 2 && answers.time && [answers.time, 2, 'time'],
  ].filter(Boolean)

  const steps = [
    () => (
      <fieldset aria-describedby={describedBy('service')}>
        <legend className="book-hidden">Service</legend>
        {error('service')}
        <div className="book-choices">
          {SERVICES.map(([key, label]) => (
            <label className="book-choice" key={key} onClick={press}>
              <input type="radio" name="service" value={key} checked={answers.service === key} onChange={() => answer({ service: key })} />
              {label}
            </label>
          ))}
        </div>
      </fieldset>
    ),
    () => (
      <>
        <p>We will confirm your day and time on WhatsApp.</p>
        <div className="book-when">
          <DayField value={answers.day} onChoose={chooseDay} onPress={press} describedBy={describedBy('day')} />
          {error('day')}
        </div>
      </>
    ),
    () => (
      <>
        <p>We are open from 9am to 5pm.</p>
        <fieldset aria-describedby={describedBy('time')}>
          <legend className="book-hidden">Time</legend>
          <div className="book-times">
            {TIMES.map((time) => (
              <label className="book-choice" key={time} onClick={press}>
                <input
                  className="book-hidden"
                  type="radio"
                  name="time"
                  value={time}
                  checked={answers.time === time}
                  disabled={isOver(time, answers.day)}
                  onChange={() => answer({ time })}
                />
                {time}
              </label>
            ))}
          </div>
          {error('time')}
        </fieldset>
      </>
    ),
    () => (
      <>
        <p>We use these only to confirm your appointment. This website does not store them.</p>
        <div className="book-fields">
          <div className="book-line">
            <label htmlFor="book-name">Your name</label>
            <input {...field('name')} type="text" autoComplete="name" maxLength={60} required />
            {error('name')}
          </div>
          <div className="book-line">
            <label htmlFor="book-phone">Phone number</label>
            <input {...field('phone')} type="tel" autoComplete="tel" maxLength={24} required />
            {error('phone')}
          </div>
          <div>
            <label htmlFor="book-note">Anything we should know? (optional)</label>
            <textarea {...field('note')} rows={2} maxLength={500} />
          </div>
        </div>
      </>
    ),
    () => (
      <>
        <p role="status">
          {opened
            ? <>Press send in WhatsApp to finish, then wait for our reply before your visit. If it did not open, <a href={requestLink(answers)} target="_blank" rel="noreferrer">open the chat here</a>.</>
            : 'WhatsApp opens with this request typed. Press send there, then wait for our reply before your visit.'}
        </p>
        <dl className="book-answers">
          {[
            ['Service', serviceName(answers.service), 0],
            ['Day', inWords(answers.day), 1],
            ['Time', answers.time, 2],
            ['Name', answers.name, DETAILS],
            ['Phone', answers.phone, DETAILS],
            ...(answers.note.trim() ? [['Note', answers.note, DETAILS]] : []),
          ].map(([label, value, from]) => (
            <div key={label}>
              <dt>{label}</dt>
              <dd>{label === 'Note' ? <span>{value}</span> : value}</dd>
              <dd><button type="button" aria-label={`Change ${label.toLowerCase()}`} onClick={() => go(from)}>Change</button></dd>
            </div>
          ))}
        </dl>
      </>
    ),
  ]

  return (
    <section className="booking" id="book" aria-labelledby="book-title" data-nav="pale" ref={sectionRef}>
      <div className="booking-card" data-on="sky">
        <LensWaves className="booking-waves" blurred />
        <h2 id="book-title">Book an appointment</h2>
        <p className="book-count">
          <span>Step {step + 1} of {TITLES.length}</span>
          <span aria-hidden="true">{two(step + 1)}/{two(TITLES.length)}</span>
        </p>
        <form className="book-form" ref={formRef} onSubmit={submit} noValidate>
          {picks.length > 0 && (
            <ul className="book-picks">
              {picks.map(([label, from, name]) => (
                <li key={name}><button type="button" aria-label={`${label}. Change the ${name}`} onClick={() => go(from)}>{label}</button></li>
              ))}
            </ul>
          )}
          <div className="book-step" key={step} data-leaving={leaving || undefined} data-first={!moved.current || undefined} style={{ '--way': way }}>
            <h3 ref={headingRef} tabIndex={-1}>{TITLES[step]}</h3>
            {steps[step]()}
          </div>
          <div className="book-foot" data-empty={step === 0 || undefined}>
            {step > 0 && <EyeButton look="left" aria-label="Back to the previous step" onClick={() => go(step - 1)}>Back</EyeButton>}
            {/* Where a press on a choice is enough, only the keyboard needs this, so it is hidden until then. */}
            <Button className={`button button-large${step < DETAILS ? ' book-keyboard' : ''}`} type="submit">{step === LAST_STEP ? 'Send on WhatsApp' : 'Continue'}</Button>
          </div>
        </form>
      </div>
    </section>
  )
}
