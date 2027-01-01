import { bookFor } from '../../links.js'
import { photo } from '../../photos.js'
import PhotoSection from './PhotoSection.jsx'

// From the client's folder.
const PHOTO = {
  name: 'floral',
  tone: 'dark',
  alt: 'A pair of glasses on a cloth printed with flowers',
  wide: (width) => photo(`eyewear-floral-desktop.avif?tr=w-${width},q-75`),
  widths: [1200, 1600, 1920],
  sizes: '100vw',
  upright: photo('eyewear-floral-mobile.avif?tr=w-1080,q-75'),
}

// Confirmed clinic facts only.
export default function KiddiePhoto() {
  return (
    <PhotoSection
      id="kiddie"
      title={<>Kiddie Eyecare:<br />eye tests for children</>}
      text="Children often do not know that they cannot see well, so they may not tell you. We see children all year. Every August, we also run a special program for ages 0 to 16."
      photo={PHOTO}
      action={{ href: bookFor('child'), label: 'Book for Your Child' }}
    />
  )
}
