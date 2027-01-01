// MADE UP, at the user's request, to show the design. They appear on the development site only:
// while MADE_UP is true, the section and its link in the menu are left out of the built site.
// Put in real reviews, in the patients' own words and with their permission, then set it to false.
export const MADE_UP = true
export const SHOW_REVIEWS = import.meta.env.DEV || !MADE_UP

export default [
  {
    first: 'Abena',
    last: 'Owusu',
    visit: 'Eye test and new glasses',
    quote: 'They explained my eye test in simple words and helped me choose a frame that suits me. I did not have to go anywhere else for my glasses.',
  },
  {
    first: 'Kwame',
    last: 'Boateng',
    visit: 'VisionCare member',
    quote: 'I pay once a year, and my eye test, frame and lenses are covered. I no longer put off checking my eyes because of the cost.',
  },
  {
    first: 'Efua',
    last: 'Asante',
    visit: 'Parent, Kiddie Eyecare',
    quote: 'My son was nervous about his first eye test, but they were patient with him and took their time. Now he reminds me to book the next one.',
  },
  {
    first: 'Yaw',
    last: 'Darko',
    visit: 'Advanced eye scan',
    quote: 'They showed me the scan of my eye and told me what it meant. I left knowing what to do next, and I felt free to ask questions.',
  },
]
