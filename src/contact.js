// Every way to reach the clinic, from its brochure and its Google Maps listing.
const PHONE = '233548481866'

export const CALL = `tel:+${PHONE}`
export const CALL_OTHER = 'tel:+233548503833'
export const EMAIL = 'mailto:kountryeyecare@gmail.com'

// Opens a WhatsApp chat with the message already typed.
export const whatsApp = (message) => `https://wa.me/${PHONE}?text=${encodeURIComponent(message)}`

export const WHATSAPP = whatsApp('Hello, I have a question about my eyes.')

export const JOIN_VISIONCARE = whatsApp('Hello, I would like to join VisionCare.')
export const ASK_MEMBERSHIP = whatsApp('Hello, I would like to know more about VisionCare membership.')

// Opens the clinic's own listing, Kountry Eyecare Ltd.
export const DIRECTIONS = 'https://www.google.com/maps/search/?api=1&query=Kountry+Eyecare+Spintex+Road+Accra'
