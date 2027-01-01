import BookingForm from '../../components/BookingForm/BookingForm.jsx'
import Page from '../../components/Page/Page.jsx'
import PageSection from '../../components/Page/PageSection.jsx'
import { CALL, DIRECTIONS } from '../../contact.js'
import { BOOK } from '../../links.js'
import './Contact.css'

const HERO = {
  eye: false,
  title: [['Contact and'], ['appointments']],
  text: 'Book online in a few steps, or call us. We are open from 9am to 5pm.',
  actions: [{ label: 'Book an Appointment', href: BOOK }, { label: 'Call Us', href: CALL }],
}

// The clinic's own listing.
const MAP = 'https://www.google.com/maps?q=Kountry+Eyecare+Spintex+Road+Accra&output=embed'

export default function Contact() {
  return (
    <Page hero={HERO}>
      <BookingForm />

      <PageSection
        id="location"
        layout="beside"
        title="Location and directions"
        text="We are at the Goil Fuel Station, Basket Junction, on Spintex Road in Accra."
        action={{ label: 'Get Directions', href: DIRECTIONS }}
      >
        <iframe className="contact-map" src={MAP} title="Map showing Kountry Eyecare on Spintex Road, Accra" loading="lazy" />
      </PageSection>
    </Page>
  )
}
