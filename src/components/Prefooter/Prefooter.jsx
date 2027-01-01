import Button from '../Button/Button.jsx'
import { useRef } from 'react'
import { CALL, DIRECTIONS } from '../../contact.js'
import { BOOK } from '../../links.js'
import useSeen from '../../useSeen.js'
import LensWaves from '../LensWaves/LensWaves.jsx'
import './Prefooter.css'

// A last invitation to book, on a white card in front of a blue sky. The sky carries on
// a little way behind the footer.
export default function Prefooter() {
  const ref = useRef(null)
  useSeen(ref)

  return (
    <section className="prefooter" id="contact" aria-labelledby="prefooter-title" data-nav="pale" ref={ref}>
      <div className="sky sky-blue" />
      <div className="prefooter-card" data-on="pale">
        <LensWaves className="prefooter-waves" />
        <div>
          <h2 id="prefooter-title">When was your last eye test?</h2>
          <div className="prefooter-buttons">
            <Button className="button button-large" href={BOOK}>Book an Appointment</Button>
            <Button className="button button-large" href={CALL}>Call Us</Button>
          </div>
        </div>
        <div className="prefooter-details">
          <span>Open from 9am to 5pm</span>
          <a href={DIRECTIONS} target="_blank" rel="noreferrer">Basket Junction, Spintex Road, Accra</a>
        </div>
      </div>
    </section>
  )
}
