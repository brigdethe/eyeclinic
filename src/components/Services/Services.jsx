import Button from '../Button/Button.jsx'
import { useRef } from 'react'
import { bookFor } from '../../links.js'
import { photo as photoUrl } from '../../photos.js'
import useCarousel from '../../useCarousel.js'
import useSeen from '../../useSeen.js'
import EyeButton from '../EyeButton/EyeButton.jsx'
import './Services.css'

// The home page's. `focus` is the part of the photo to keep in the crop, and `book` the service
// the booking form opens with.
const SERVICES = [
  {
    name: 'Eye tests',
    text: 'A full check of your vision and the health of your eyes.',
    photo: 'img-4.jpg',
    focus: '27% 50%',
    book: 'eye-test',
  },
  {
    name: 'Advanced eye scans',
    text: 'Detailed images of the back of your eye (OCT) and tests of your side vision (visual field).',
    photo: 'img-6.jpg',
    focus: '50% 50%',
    book: 'scan',
  },
  {
    name: 'Frames',
    text: 'Try on our frames and choose the pair that suits you.',
    photo: 'img-2.jpg',
    focus: '58% 50%',
    book: 'frames',
  },
  {
    name: 'Prescription lenses',
    text: 'Single vision lenses for near or far, and progressive lenses for both.',
    photo: 'img-10.jpg',
    focus: '50% 50%',
    book: 'lenses',
  },
]

// A heading, a line of help and a row of photo cards, each opening the booking form. The home
// page's services unless it is given others.
export default function Services({
  id = 'services',
  title = 'Our eye care services',
  text = 'Choose a service to book it. If you are not sure which one you need, start with an eye test.',
  items = SERVICES,
}) {
  const sectionRef = useRef(null)
  const cardsRef = useRef(null)
  const { ends, step } = useCarousel(cardsRef)

  useSeen(sectionRef)

  return (
    <section className="services" id={id} aria-labelledby={`${id}-title`} data-nav="pale" ref={sectionRef}>
      <div className="services-header">
        <h2 id={`${id}-title`}>{title}</h2>
        <p className="services-intro">{text}</p>
      </div>
      <ul className="services-cards" ref={cardsRef}>
        {items.map(({ name, text: details, photo, focus, book }, i) => (
          <li key={name} style={{ '--i': i }}>
            <a className="service-card" href={bookFor(book)}>
              <img src={photoUrl(photo)} alt="" loading="lazy" decoding="async" style={{ objectPosition: focus }} />
              <h3>{name}</h3>
              <div className="service-card-end">
                <p>{details}</p>
                <Button as="span" className="button">Book</Button>
              </div>
            </a>
          </li>
        ))}
      </ul>
      {!(ends.start && ends.end) && (
        <div className="services-steps">
          <EyeButton look="left" aria-label="Previous card" disabled={ends.start} onClick={() => step(-1)}>
            Previous
          </EyeButton>
          <EyeButton look="right" aria-label="Next card" disabled={ends.end} onClick={() => step(1)}>
            Next
          </EyeButton>
        </div>
      )}
    </section>
  )
}
