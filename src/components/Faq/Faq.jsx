import Button from '../Button/Button.jsx'
import { useRef } from 'react'
import Accordion from '../Accordion/Accordion.jsx'
import { CALL, DIRECTIONS, WHATSAPP } from '../../contact.js'
import useSeen from '../../useSeen.js'
import './Faq.css'

// Only what the clinic has confirmed. The days it opens are not, so the answer asks people
// to check the day first.
const QUESTIONS = [
  {
    title: 'How do I book an appointment?',
    details: <>Press any “Book” button and choose a service, a day and a time. WhatsApp then opens with your request already typed, so you only have to send it. Please wait for our reply before your visit. You can also <a href={CALL}>call 0548481866</a>.</>,
  },
  {
    title: 'What are your opening hours?',
    details: 'We are open from 9am to 5pm. Please contact us before your visit to confirm the day.',
  },
  {
    title: 'Which payment methods do you accept?',
    details: 'We accept mobile money and cash.',
  },
  {
    title: 'What happens during an eye test?',
    details: 'We check how well you see, near and far, and how healthy your eyes are. We then explain your results in simple terms and tell you what to do next.',
  },
  {
    title: 'How much does VisionCare cost, and how do I join?',
    details: 'Basic is GHS\u00a0600 a year, Plus is GHS\u00a01,650 and Premium is GHS\u00a02,750. Every plan includes an eye test, a frame and lenses. Join at our reception desk, and your benefits start immediately.',
  },
  {
    title: 'Where are you located?',
    details: <>We are at the Goil Fuel Station, Basket Junction, on Spintex Road in Accra. <a href={DIRECTIONS} target="_blank" rel="noreferrer">Get directions</a>.</>,
  },
]

// The questions people ask before they come, and a way to ask any other.
export default function Faq() {
  const ref = useRef(null)
  useSeen(ref)

  return (
    <section className="faq" id="faq" aria-labelledby="faq-title" data-nav="pale" ref={ref}>
      <div className="faq-header" data-on="pale">
        <h2 id="faq-title">Frequently asked questions</h2>
        <p>If your question is not listed, please contact us.</p>
        <Button className="button button-large" href={WHATSAPP} target="_blank" rel="noreferrer">Ask on WhatsApp</Button>
      </div>
      <Accordion items={QUESTIONS} />
    </section>
  )
}
