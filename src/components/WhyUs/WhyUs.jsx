import { useRef } from 'react'
import Accordion from '../Accordion/Accordion.jsx'
import FocusText from '../FocusText/FocusText.jsx'
import useFocusOnRise from '../FocusText/useFocusOnRise.js'
import './WhyUs.css'

// Each opens to say more.
const REASONS = [
  {
    title: 'Clear explanations',
    details: 'After your eye test, we explain your results in simple terms and tell you what to do next. You are welcome to ask questions.',
  },
  {
    title: 'Advanced eye scans',
    details: 'Our OCT scan takes a detailed image of the back of your eye. Our visual field test measures how well you see to the sides.',
  },
  {
    title: 'Eye tests and glasses in one place',
    details: 'After your eye test, you can choose your frame and lenses at the clinic, from single vision to progressive.',
  },
  {
    title: 'Yearly membership plans',
    details: 'VisionCare membership covers your eye test, a frame and lenses with one yearly payment, from GHS\u00a0600.',
  },
  {
    title: 'Eye care for all ages',
    details: 'We see children and adults throughout the year, and we run a special program for children every August.',
  },
]

// Why to choose the clinic, then the heading for the two programs, which follow in PhotoSection.
export default function WhyUs() {
  const reasonsRef = useRef(null)
  const programsRef = useRef(null)
  useFocusOnRise(reasonsRef)
  useFocusOnRise(programsRef)

  return (
    <section className="why-us" id="why" aria-labelledby="why-title" data-nav="pale">
      <div className="reasons" ref={reasonsRef}>
        <h2 id="why-title"><FocusText>Why choose Kountry Eyecare</FocusText></h2>
        <Accordion items={REASONS} focus />
      </div>
      <h2 className="programs-title" ref={programsRef}><FocusText>Special Programs</FocusText></h2>
    </section>
  )
}
