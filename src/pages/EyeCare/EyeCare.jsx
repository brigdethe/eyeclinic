import Accordion from '../../components/Accordion/Accordion.jsx'
import FeatureTabs from '../../components/FeatureTabs/FeatureTabs.jsx'
import Page from '../../components/Page/Page.jsx'
import PageSection from '../../components/Page/PageSection.jsx'
import { CALL } from '../../contact.js'
import { BOOK, bookFor } from '../../links.js'
import { photo } from '../../photos.js'
import './EyeCare.css'

const HERO = {
  title: [['Eye care'], ['for all ages']],
  text: 'Eye tests, eye scans and glaucoma care at our clinic on Spintex Road, Accra.',
  actions: [{ label: 'Book an Appointment', href: BOOK }, { label: 'Call Us', href: CALL }],
}

const TEST = [
  {
    tab: 'Sight',
    title: 'We check your sight',
    text: 'This covers seeing far away, as when you drive, and close up, as when you read.',
    src: photo('img-4.jpg'),
    alt: 'A smiling man having his eyes tested with a trial frame',
    focus: '0 50%', // Keeps his face clear of the panel on tablets.
  },
  {
    tab: 'Health',
    title: 'We check the health of your eyes',
    text: 'Some eye problems do not affect your sight at first, so we look for them too.',
    src: photo('img-1.jpg'),
    alt: 'A man resting his chin on an eye machine while a blue light shines on his eye',
    focus: '0 50%', // Keeps his face clear of the panel on tablets.
  },
  {
    tab: 'Results',
    title: 'We explain your results',
    text: 'We use simple terms and tell you what to do next. You are welcome to ask questions.',
    src: photo('middle-right.jpeg_3f26a164_2K.jpg?tr=w-1600,q-80'),
    alt: 'A smiling woman in a white coat at the clinic',
    focus: '84% 50%',
  },
  {
    tab: 'Glasses',
    title: 'You choose glasses, if you need them',
    text: 'Our frames and lenses are at the same clinic, from single vision to progressive.',
    src: photo('img-2.jpg'),
    alt: 'A woman smiling as she tries on glasses beside a shelf of frames',
    focus: '58% 50%',
  },
]

// General, well-known advice, in careful words.
const SIGNS = [
  {
    title: 'Your sight is blurred',
    details: 'Blurred sight, near or far, often means that you need glasses or new lenses. It can also have other causes, so have it checked.',
  },
  {
    title: 'Small print is hard to read',
    details: 'Many people find small print harder to read from about the age of 40. Reading glasses or progressive lenses can help.',
  },
  {
    title: 'You have headaches or tired eyes',
    details: 'These can have many causes. If they come after reading, driving or using a screen, an eye test can show whether your sight is one of them.',
  },
  {
    title: 'You have diabetes, or a relative has glaucoma',
    details: 'Diabetes can damage the back of the eye before you notice a change. Glaucoma is more common when a close relative has it. Tell us when you book.',
  },
  {
    title: 'Your sight changes suddenly',
    details: <>Sudden loss of sight, flashes of light, many new floating spots, severe eye pain or an eye injury need urgent care. <a href={CALL}>Call us</a> at once, or go to the nearest hospital if we are closed.</>,
  },
]

const SCANS = [
  {
    id: 'oct-scan',
    name: 'OCT scan',
    tone: 'blue',
    action: { label: 'Book an OCT Scan', href: bookFor('scan', 'I would like an OCT scan.') },
    slides: [
      { tab: 'Overview', label: null, title: 'OCT scan', text: 'A detailed image of the layers at the back of your eye.' },
      { tab: 'What happens', title: 'What happens during the scan', text: 'You look into a machine and keep still while it takes the image.' },
      { tab: 'Who it is for', title: 'Who the scan is for', text: 'People who need a closer check for glaucoma, or for damage from diabetes.' },
    ],
  },
  {
    id: 'visual-field-test',
    name: 'Visual field test (VFT)',
    tone: 'green',
    action: { label: 'Book a Visual Field Test', href: bookFor('scan', 'I would like a visual field test (VFT).') },
    slides: [
      { tab: 'Overview', label: null, title: 'Visual field test (VFT)', text: 'A test that measures how well you see to the sides while you look ahead.' },
      { tab: 'What happens', title: 'What happens during the test', text: 'You look straight ahead and press a button each time you see a small light.' },
      { tab: 'Who it is for', title: 'Who the test is for', text: 'People who have glaucoma, may have it, or notice gaps in their side vision.' },
    ],
  },
]

const GLAUCOMA = [
  {
    tab: 'Overview',
    label: null,
    title: 'Glaucoma management',
    text: 'Glaucoma damages the nerve at the back of the eye, often without early signs. Sight already lost does not come back, so regular checks matter.',
    src: photo('cover-page.jpeg'),
    alt: 'An eye doctor examining a man’s eyes through a slit lamp',
    focus: '55% 50%',
  },
  {
    tab: 'Who',
    title: 'Who can have glaucoma',
    text: 'Anyone can have it. It is more common after the age of 40, in Black people, and when a close relative has it.',
    src: photo('img-9.jpg'),
    alt: 'A slit lamp, used to look closely at the eye, on a desk beside a yellow chair',
    focus: '50% 50%',
  },
  {
    tab: 'Care',
    title: 'Checks and care',
    text: 'We check your eyes, with scans if you need them. We explain what we find in simple terms. If you have glaucoma, we manage it with you over time.',
    src: photo('img-7.jpg'),
    alt: 'An eye doctor looking through a slit lamp at a patient’s eyes',
    focus: '62% 40%',
  },
]

// The services, each with an id that other pages can link to.
export default function EyeCare() {
  return (
    <Page hero={HERO}>
      <PageSection
        id="eye-tests"
        title="Eye tests"
        text="An eye test checks how well you see and how healthy your eyes are. It is for everyone, whether or not you wear glasses."
      >
        <FeatureTabs
          id="eye-test-steps"
          title="What happens at an eye test"
          slides={TEST}
          action={{ label: 'Book an Eye Test', href: bookFor('eye-test') }}
        />
      </PageSection>

      <PageSection
        id="when-to-test"
        layout="beside"
        title="When to have an eye test"
        text="Regular eye tests can find a problem before you notice it. Book one soon if any of these apply to you. If your sight changes suddenly, do not wait for an appointment."
      >
        <Accordion items={SIGNS} />
      </PageSection>

      <PageSection
        id="eye-scans"
        title="Advanced eye scans"
        text="Some eye problems start before you can see or feel them. These two scans help us to find them and to follow any change."
      >
        <div className="eye-care-scans">
          {SCANS.map(({ name, ...card }) => <FeatureTabs key={name} title={name} {...card} />)}
        </div>
        <p className="eye-care-note">
          VisionCare Plus includes one scan a year if you need it, and Premium includes a scan every
          year. <a href="/visioncare/">See the membership plans</a>.
        </p>
      </PageSection>

      <div className="eye-care-feature" data-nav="pale">
        <FeatureTabs
          id="glaucoma"
          title="Glaucoma management"
          tone="green"
          slides={GLAUCOMA}
          action={{ label: 'Book a Glaucoma Check', href: bookFor('glaucoma') }}
        />
      </div>
    </Page>
  )
}
