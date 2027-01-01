import { EMAIL, whatsApp } from '../../contact.js'
import { photo } from '../../photos.js'

// The clinic's own hiring poster is the source. It does not state qualifications,
// salary, employment type or a closing date; do not invent them.
export const ROLE = {
  title: 'Business Development Manager',
  category: 'Business development',
  location: 'Spintex Road, Accra',
  responsibilities: [
    'Identify new business opportunities.',
    'Build and maintain client relationships.',
    'Lead and guide the business development team.',
    'Develop and execute growth strategies.',
  ],
  poster: photo('bd-manager.jpg'),
}

export const APPLY = `${EMAIL}?subject=${encodeURIComponent(`Application: ${ROLE.title}`)}`
export const ASK_ABOUT_ROLE = whatsApp(`Hello, I would like to ask about the ${ROLE.title} role advertised by Kountry Eyecare.`)
