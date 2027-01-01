import { JOIN_VISIONCARE } from '../../contact.js'
import { photo } from '../../photos.js'
import PhotoSection from './PhotoSection.jsx'

// Both are the client's own. The wide one is the upright one with a room added beside it.
const PHOTO = {
  name: 'sign',
  alt: 'A smiling person in a white coat, standing with folded arms',
  wide: (width) => photo(`middle-right.jpeg_3f26a164_2K.jpg?tr=w-${width},q-80`),
  widths: [1200, 1600, 2000, 2688],
  sizes: 'max(100vw, 185vh)', // It fills the height too, so it can be wider than the screen.
  upright: photo('middle-right.jpeg'), // Only 720px wide, so it is for phones alone.
  phonesOnly: true,
}

// Prices and benefits from the clinic's confirmed VisionCare brochure.
export default function VisionCarePhoto() {
  return (
    <PhotoSection
      id="visioncare"
      title={<>VisionCare: your yearly<br />eye care plan</>}
      text={"One yearly payment covers your eye test, a frame and lenses. Basic is GHS\u00a0600, Plus is GHS\u00a01,650 and Premium is GHS\u00a02,750. Plus and Premium add progressive lenses and priority booking. Join at our reception desk."}
      photo={PHOTO}
      action={{ href: JOIN_VISIONCARE, label: 'Join VisionCare' }}
    />
  )
}
