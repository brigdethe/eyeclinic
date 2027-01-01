import FeatureTabs from '../../components/FeatureTabs/FeatureTabs.jsx'
import Draft from '../../components/Page/Draft.jsx'
import Page from '../../components/Page/Page.jsx'
import PageSection from '../../components/Page/PageSection.jsx'
import PhotoSection from '../../components/PhotoSection/PhotoSection.jsx'
import Services from '../../components/Services/Services.jsx'
import { CALL, DIRECTIONS } from '../../contact.js'
import { BOOK } from '../../links.js'
import { photo } from '../../photos.js'
import './About.css'

const HERO = {
  title: [['About'], ['Kountry', 'Eyecare']],
  text: 'Have your eyes tested and your glasses fitted at one clinic. We see children and adults on Spintex Road, Accra.',
  actions: [{ label: 'Book an Appointment', href: BOOK }, { label: 'Call Us', href: CALL }],
}

// The clinic's own, and only 1080px wide.
const EXAM = {
  name: 'exam',
  alt: "An eye doctor looking into a man's eyes through a slit lamp at the clinic",
  wide: () => photo('cover-page.jpeg'),
  widths: [1080],
  sizes: '100vw',
  upright: photo('cover-page.jpeg'),
}

const FACILITIES = [
  {
    name: 'Eye tests and scans',
    text: 'Eye tests, detailed images of the back of the eye (OCT) and tests of your side vision (visual field).',
    photo: 'img-9.jpg',
    focus: '30% 50%',
    book: 'eye-test',
  },
  {
    name: 'Frames to try on',
    text: 'Try on our frames and choose the pair that suits you.',
    photo: 'img-5.jpg',
    focus: '40% 50%',
    book: 'frames',
  },
  {
    name: 'Lenses fitted',
    text: 'We fit your frame with the lenses you need, from single vision to progressive.',
    photo: 'img-8.jpg',
    focus: '66% 50%',
    book: 'lenses',
  },
]

// The photos are the user's choice. MTN's is only 640px wide.
const RECEPTION = [
  {
    tab: 'Hours',
    title: 'Open from 9am to 5pm',
    text: 'Join VisionCare at the desk and your benefits start immediately. You can also ask about eye tests, frames and lenses.',
    src: photo('img-9.jpg'),
    alt: 'A slit lamp, used to look closely at the eye, on a desk beside a yellow chair',
    focus: '50% 50%',
  },
  {
    tab: 'Payment',
    title: 'Mobile money or cash',
    text: 'You can pay either way at the clinic. VisionCare membership is one payment a year, from GHS\u00a0600.',
    src: photo('mtn.jpg'),
    backdrop: photo('mtn.jpg?tr=w-320,bl-30'), // The logo stays whole.
    alt: 'The MTN logo on a yellow background',
  },
  {
    tab: 'Address',
    title: 'Spintex Road, Accra',
    text: 'We are at the Goil Fuel Station, Basket Junction. Open the map to see the way from where you are.',
    src: photo('img-5.jpg'),
    alt: 'Several pairs of glasses lying on an eye test chart',
    focus: '50% 50%',
    action: { label: 'Get Directions', href: DIRECTIONS },
  },
]

// The history and the team wait for the clinic's own facts, so the built site leaves them out.
const WAITING = import.meta.env.DEV

export default function About() {
  return (
    <Page hero={HERO}>
      <PageSection
        id="mission"
        title={<span className="statement about-mission">Our mission is to make good eye care easy to reach for every family.</span>}
        text="Good eyesight helps people to learn, work and care for their families. We offer eye tests, eye scans, frames and lenses in one clinic, so that you do not have to go from place to place. We see children and adults, and we offer eye care at home for elderly people. We explain every result in simple terms, so that you can make informed decisions about the health of your eyes."
      />
      <PhotoSection
        id="who-we-see"
        title={<>Eye care for<br />children and adults</>}
        text="We test your eyes, explain the results in simple terms and tell you what to do next. We see children all year."
        photo={EXAM}
        action={{ label: 'See Our Services', href: '/eye-care/' }}
      />
      {WAITING && (
        <PageSection id="history" layout="beside" title="Our history">
          <Draft>the year it opened, who founded it and why, and anything important that has happened since.</Draft>
        </PageSection>
      )}
      <Services
        id="facilities"
        title="Our facilities"
        text="You can have your eye test, choose your frame and get your lenses in one place."
        items={FACILITIES}
      />
      {WAITING && (
        <PageSection id="team" layout="beside" title="Our team">
          <Draft>each person's name, role, qualifications and photo, with their permission to show them here.</Draft>
        </PageSection>
      )}
      <div className="about-reception" data-nav="pale">
        <FeatureTabs
          id="reception"
          title="Visit our reception desk"
          slides={RECEPTION}
          action={{ label: 'Plan Your Visit', href: '/contact/' }}
        />
      </div>
    </Page>
  )
}
