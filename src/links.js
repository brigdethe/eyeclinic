// The site's pages, in the menu's order, with the colour of their hero's sky, which alternates
// from the home page's green. Each has its own folder with an index.html.
export const HOME = '/'

// Where the visitor is, always written as below: with a slash at the end and no index.html.
export const HERE = window.location.pathname.replace(/index\.html$/, '').replace(/\/?$/, '/')

// The booking form on the Contact page, which every "Book" button opens. `bookFor` opens it with the
// service chosen, and perhaps a note typed: the names are in src/components/BookingForm/booking.js.
// On the Contact page it is the anchor alone, so that it never reloads a form that is half filled in.
export const BOOK = HERE === '/contact/' ? '#book' : '/contact/#book'
export const bookFor = (service, note) => `/contact/?for=${service}${note ? `&note=${encodeURIComponent(note)}` : ''}#book`

export const PAGES = [
  ['About Us', '/about/', 'blue'],
  ['Eye Care', '/eye-care/', 'green'],
  ['Eyewear', '/eyewear/', 'blue'],
  ['VisionCare Membership', '/visioncare/', 'green'],
  ['Contact & Appointments', '/contact/', 'blue'],
  ['Careers', '/careers/', 'green'],
]
