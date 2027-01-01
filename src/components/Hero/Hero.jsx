import Button from '../Button/Button.jsx'
import { useRef } from 'react'
import { CALL, DIRECTIONS, WHATSAPP } from '../../contact.js'
import { BOOK } from '../../links.js'
import Eyeball from '../Eyeball/Eyeball.jsx'
import FocusText from '../FocusText/FocusText.jsx'
import HeroWaves from './HeroWaves.jsx'
import HeroWord from './HeroWord.jsx'
import useHeroScroll from './useHeroScroll.js'
import './Hero.css'

export default function Hero({ phase, eyeRef, onEyeSettled }) {
  const heroRef = useRef(null)
  const { tilt, eye } = useHeroScroll(heroRef)

  return (
    <section className="hero" aria-label="Introduction" data-nav="sky" ref={heroRef}>
      <div className="sky sky-green" />
      {phase !== 'intro' && <HeroWaves eye={eye} awake={phase === 'reveal' || phase === 'done'} />}
      <div className="hero-head">
        <h1 className="hero-title">
          {/* The 3D eye stands in for the word "eyes". The lines break as
              wide:    A lifetime of / healthy (eyes) and / vision
              upright: A lifetime of / healthy (eyes) / and vision */}
          <HeroWord from="below">A lifetime of</HeroWord>{' '}<br />
          <HeroWord from="right">healthy</HeroWord>{' '}
          <span className="hero-eye-slot"><span>eyes</span></span>{' '}<br className="upright-break" />
          <HeroWord from="left" upright="above">and</HeroWord>{' '}<br className="wide-break" />
          <HeroWord from="above">vision</HeroWord>
        </h1>
        <div className="hero-buttons">
          <Button className="button button-large" href={BOOK}>Book an Appointment</Button>
          <Button className="button button-large" href={CALL}>Call Us</Button>
        </div>
      </div>
      <div className="statement hero-statement" id="about">
        <p>
          <FocusText>
            Blurry vision is not normal. Kountry Eyecare provides full eye tests, advanced eye scans, frames and prescription lenses for children and adults. Our mission is to make good eye care easy to reach for every family. Visit us at
          </FocusText>{' '}
          <a href={DIRECTIONS} target="_blank" rel="noreferrer" aria-label="Basket Junction, Spintex Road, Accra, on Google Maps">
            <span className="hero-address"><FocusText>Basket Junction,</FocusText></span>{' '}
          <span className="hero-address"><FocusText>Spintex Road, Accra.</FocusText></span>
          </a>
        </p>
        <div className="hero-buttons">
          <Button className="button button-large" href={WHATSAPP} target="_blank" rel="noreferrer">Message on WhatsApp</Button>
          <Button className="button button-large" href={DIRECTIONS} target="_blank" rel="noreferrer">Get Directions</Button>
        </div>
      </div>
      <div className="hero-track">
        <div className="hero-stage">
          <div className="hero-eye">
            <Eyeball
              ref={eyeRef}
              start={phase !== 'intro'}
              awake={phase === 'reveal' || phase === 'done'}
              tilt={tilt}
              onSettled={onEyeSettled}
            />
          </div>
        </div>
      </div>
    </section>
  )
}
