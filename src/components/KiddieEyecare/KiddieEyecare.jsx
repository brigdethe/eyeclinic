import FeatureTabs from '../FeatureTabs/FeatureTabs.jsx'
import { bookFor } from '../../links.js'
import { pexels, photo } from '../../photos.js'

// The existing Kiddie Eyecare copy and confirmed clinic facts, split into tabs.
const SLIDES = [
  {
    tab: 'Overview',
    label: null,
    title: 'Kiddie Eyecare',
    text: 'Children often do not know that they cannot see well. An eye test is a good idea even if your child has not complained.',
    // By Rodrigo Mayorca: https://www.pexels.com/photo/a-children-wearing-colorful-eyeglasses-8304517/
    src: pexels(8304517, 1600),
    alt: 'Five smiling children in colourful glasses, lying with their heads together',
    focus: '50% 50%',
  },
  {
    tab: 'Ages',
    title: 'Eye care for ages 0 to 16',
    text: 'We see babies, children and teenagers, including those having their first eye test.',
    src: photo('img-3.jpg'),
    alt: 'A trial frame held in front of an eye test chart',
    focus: '58% 50%',
  },
  {
    tab: 'August',
    title: 'Eyes on Kiddie Eyecare',
    text: 'Our special August program for children aged 0 to 16. Contact us to find out what it includes.',
    src: photo('img-8.jpg'),
    alt: 'Trial frames and lenses used for eye tests',
    focus: '60% 50%',
  },
  {
    tab: 'All year',
    title: 'Eye tests all year',
    text: 'Eye tests for children are available every month of the year. You do not need to wait for August.',
    src: photo('img-9.jpg'),
    alt: 'Eye examination equipment beside a chair',
    focus: '65% 50%',
  },
]

export default function KiddieEyecare() {
  return (
    <FeatureTabs id="kiddie" title="Kiddie Eyecare" label="Children’s eye care"
      tabLabel="Children’s eye care" slides={SLIDES}
      action={{ href: bookFor('child'), label: 'Book for Your Child' }} />
  )
}
