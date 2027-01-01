import FeatureTabs from '../FeatureTabs/FeatureTabs.jsx'
import { ASK_MEMBERSHIP } from '../../contact.js'
import { photo } from '../../photos.js'

// Annual prices and benefits from the clinic's confirmed VisionCare brochure.
const SLIDES = [
  {
    tab: 'Overview',
    title: 'VisionCare Membership',
    text: 'One yearly payment covers your eye test, a frame and lenses. Plans start at GHS\u00a0600 a year. Join at our reception desk, and your benefits start immediately.',
    src: photo('img-7.jpg'),
    alt: 'An eye doctor examining a patient using an eye scanner',
    focus: '62% 40%',
  },
  {
    tab: 'Basic',
    label: 'Basic plan',
    title: 'GHS 600 a year',
    text: 'One eye test, a frame and single vision lenses with white AR.',
    src: photo('img-2.jpg'),
    alt: 'A woman trying on eyeglasses',
    focus: '58% 50%',
  },
  {
    tab: 'Plus',
    label: 'Plus plan',
    title: 'GHS 1,650 a year',
    text: 'One eye test, a frame and progressive photo AR lenses. You also get priority booking, and one OCT or visual field scan if you need it.',
    src: photo('img-10.jpg'),
    alt: 'A trial lens held above a set of examination lenses',
    focus: '50% 50%',
  },
  {
    tab: 'Premium',
    label: 'Premium plan',
    title: 'GHS 2,750 a year',
    text: 'Two eye tests, a scan every year, a frame and progressive photo BB lenses. You also get priority booking, chronic care support and a replacement frame.',
    src: photo('img-6.jpg'),
    alt: 'Eye scanning equipment used for an advanced eye examination',
    focus: '50% 50%',
  },
]

export default function VisionCare() {
  return (
    <FeatureTabs id="visioncare" title="VisionCare Membership" label="Annual membership"
      tabLabel="VisionCare membership plans" slides={SLIDES} tone="green"
      action={{ href: ASK_MEMBERSHIP, label: 'Ask About Membership' }} />
  )
}
