import { useState } from 'react'
import Accordion from '../../components/Accordion/Accordion.jsx'
import FeatureTabs from '../../components/FeatureTabs/FeatureTabs.jsx'
import { FIRST_LOOK, Glasses, GlassesOptions } from '../../components/GlassesPicker/GlassesPicker.jsx'
import Page from '../../components/Page/Page.jsx'
import PageSection from '../../components/Page/PageSection.jsx'
import PhotoSection from '../../components/PhotoSection/PhotoSection.jsx'
import { CALL, whatsApp } from '../../contact.js'
import { BOOK, bookFor } from '../../links.js'
import { pexels, photo } from '../../photos.js'
import './Eyewear.css'

const VISIONCARE = '/visioncare/'
const ASK_LENSES = whatsApp('Hello, I have a question about lenses.')

const HERO = {
  title: [['Frames and'], ['prescription', 'lenses']],
  text: 'Try on frames at the clinic and choose the pair that suits you. We will fit it with the lenses you need.',
  actions: [{ label: 'Book an Appointment', href: BOOK }, { label: 'Call Us', href: CALL }],
}

// The client's own.
const GREEN = {
  name: 'eyewear-green',
  tone: 'dark',
  alt: 'Three pairs of glasses, two black and one blue, on a white plate among green leaves',
  wide: (width) => photo(`eyewear-green-desktop.jpg?tr=w-${width},q-80`),
  widths: [1200, 1600, 2000, 2400],
  sizes: 'max(100vw, 160vh)', // It fills the height too, so it can be wider than the screen.
  upright: photo('eyewear-green-mobile-portrait.jpg?tr=w-1080,q-80'),
}

const FLORAL = {
  name: 'floral',
  tone: 'dark',
  alt: 'A pair of glasses on a cloth printed with flowers',
  wide: (width) => photo(`eyewear-floral-desktop.avif?tr=w-${width},q-75`),
  widths: [1200, 1600, 1920],
  sizes: '100vw',
  upright: photo('eyewear-floral-mobile.avif?tr=w-1080,q-75'),
}

// General knowledge about how glasses should sit.
const FIT = [
  {
    title: 'The frame stays in place',
    details: 'It should rest evenly on your nose and ears. Look down and smile: the frame should not slide or lift.',
  },
  {
    title: 'Nothing presses on your skin',
    details: 'The frame should not pinch your nose or press the sides of your head. Keep it on for a few minutes before you decide.',
  },
  {
    title: 'Your eyes are near the middle of the lenses',
    details: 'You should look through the lenses with ease, not over the top or past the edges.',
  },
  {
    title: 'The lenses are tall enough for progressive',
    details: 'Progressive lenses hold your far and near vision one above the other. A very shallow frame may not leave enough room for both.',
  },
]

const SINGLE_VISION = [
  {
    tab: 'Overview',
    label: null,
    title: 'Single vision lenses',
    text: 'One lens for one distance. Choose them if you need help to see far away, or to see close up, but not both.',
    src: photo('img-10.jpg'),
    alt: 'A hand holding a round lens above a tray of test lenses',
    focus: '40% 50%',
  },
  {
    tab: 'Far',
    title: 'To see far away',
    text: 'For driving, watching television or seeing the board in class.',
    src: photo('img-3.jpg'),
    alt: 'A trial frame held in front of an eye test chart',
    focus: '58% 50%',
  },
  {
    tab: 'Near',
    title: 'To see close up',
    text: 'For reading, sewing or using your phone.',
    // By Tima Miroshnichenko: https://www.pexels.com/photo/a-man-with-eyeglasses-reading-a-book-6322874/
    src: pexels(6322874, 1600),
    alt: 'A man in glasses reading a book on a sofa',
    focus: '50% 40%',
  },
]

// From the clinic's VisionCare brochure, which does not say what white AR, photo AR and photo BB mean.
const OPTIONS = [
  {
    tab: 'White AR',
    label: 'Basic plan',
    title: 'Single vision (white AR)',
    text: 'For one distance, near or far. These lenses are included in the Basic plan, at GHS\u00a0600 a year.',
    src: photo('img-5.jpg'),
    alt: 'Several pairs of glasses lying on an eye test chart',
    focus: '50% 50%',
  },
  {
    tab: 'Photo AR',
    label: 'Plus plan',
    title: 'Progressive (photo AR)',
    text: 'For near, far and in between. These lenses are included in the Plus plan, at GHS\u00a01,650 a year.',
    src: photo('img-2.jpg'),
    alt: 'A smiling woman trying on a pair of glasses beside a display of frames',
    focus: '60% 50%',
  },
  {
    tab: 'Photo BB',
    label: 'Premium plan',
    title: 'Progressive (photo BB)',
    text: 'For near, far and in between. These lenses are included in the Premium plan, at GHS\u00a02,750 a year.',
    src: photo('img-8.jpg'),
    alt: 'A trial frame lying on rows of test lenses',
    focus: '50% 50%',
  },
]

export default function Eyewear() {
  const [look, setLook] = useState(FIRST_LOOK)
  const glasses = (onReady) => <Glasses look={look} onReady={onReady} />

  return (
    <Page hero={{ ...HERO, glasses }}>
      <GlassesOptions look={look} onChange={setLook} />
      <PhotoSection
        id="try-on"
        title={<>Try on frames<br />at the clinic</>}
        text="These frames are examples. Visit us to see the frames we have."
        photo={GREEN}
        action={{ href: bookFor('frames'), label: 'Book a Visit' }}
      />
      <PageSection
        id="fit"
        layout="beside"
        title="How to choose a frame that fits"
        text="Check these four things when you try on a pair. We can help you compare them."
      >
        <Accordion items={FIT} />
      </PageSection>
      <PageSection
        id="lenses"
        title="Prescription lenses"
        text="Your eye test shows which lenses you need."
      >
        <FeatureTabs
          id="single-vision"
          title="Single vision lenses"
          tone="green"
          slides={SINGLE_VISION}
          action={{ href: bookFor('eye-test'), label: 'Book an Eye Test' }}
        />
      </PageSection>
      <PageSection
        id="lens-options"
        title="Lens options"
        text="Our VisionCare plans include these three options. Ask us what each one does before you choose."
      >
        <FeatureTabs
          id="lens-plans"
          title="Lens options"
          slides={OPTIONS}
          action={{ href: ASK_LENSES, label: 'Ask on WhatsApp' }}
        />
      </PageSection>
      <PhotoSection
        id="visioncare"
        title={<>A frame and lenses in<br />every VisionCare plan</>}
        text={'VisionCare is our yearly eye care plan. Every plan includes an eye test, a frame and lenses, from GHS\u00a0600 a year.'}
        photo={FLORAL}
        action={{ href: VISIONCARE, label: 'Compare the Plans' }}
      />
    </Page>
  )
}
