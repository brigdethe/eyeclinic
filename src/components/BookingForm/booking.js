import { whatsApp } from '../../contact.js'

// What people can book: the name used in links (/contact/?for=eye-test#book), what the page shows, and
// how it reads in the message.
export const SERVICES = [
  ['eye-test', 'Eye test', 'an eye test'],
  ['child', 'Eye test for a child', 'an eye test for a child'],
  ['scan', 'Eye scan', 'an eye scan'],
  ['glaucoma', 'Glaucoma check', 'a glaucoma check'],
  ['home-visit', 'Home visit for an elderly person', 'a home visit for an elderly person'],
  ['frames', 'Frames', 'frames'],
  ['lenses', 'Prescription lenses', 'prescription lenses'],
  ['visioncare', 'VisionCare membership', 'VisionCare membership'],
  ['not-sure', 'I am not sure', null],
]

export const serviceName = (service) => SERVICES.find(([key]) => key === service)?.[1]

// The clinic is open from 9am to 5pm, so the last hour to ask for is 4pm.
const LAST_HOUR = 16
const MONTHS_AHEAD = 6
export const ANY_TIME = 'Any time'
export const TIMES = [
  ANY_TIME,
  ...[9, 10, 11, 12, 13, 14, 15, 16].map((hour) => `${hour > 12 ? hour - 12 : hour}${hour < 12 ? 'am' : 'pm'}`),
]

// Ghana keeps UTC all year, so UTC is the clinic's own time wherever the visitor is. Days are
// written 2027-01-05, which also sorts them.
export const iso = (date) => date.toISOString().slice(0, 10)
const now = () => new Date()

export const firstDay = () => {
  const date = now()
  if (date.getUTCHours() >= LAST_HOUR) date.setUTCDate(date.getUTCDate() + 1)
  return iso(date)
}

export const lastDay = () => {
  const date = now()
  return iso(new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + MONTHS_AHEAD + 1, 0)))
}

// Today's hours that have begun can no longer be asked for.
export const isOver = (time, day) => {
  const hour = TIMES.indexOf(time) + 8
  return time !== ANY_TIME && day === iso(now()) && hour <= now().getUTCHours()
}

export const inWords = (day, options = { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }) => (
  new Date(`${day}T00:00Z`).toLocaleDateString('en-GB', { ...options, timeZone: 'UTC' })
)

// What is still missing, step by step. The last step only shows the answers. The details' messages
// stand in the space between two lines, so they are short.
const CHECKS = [
  ({ service }) => ({ service: !service && 'Please choose a service.' }),
  ({ day }) => ({ day: (!day || day < firstDay()) && 'Please choose a day.' }),
  ({ day, time }) => ({ time: (!time || isOver(time, day)) && 'Please choose a time.' }),
  ({ name, phone }) => ({
    name: !name.trim() && 'Enter your name',
    phone: !/^\+?\d{9,15}$/.test(phone.replace(/[\s()-]/g, '')) && (phone.trim() ? 'Check your number' : 'Enter your number'),
  }),
]
export const LAST_STEP = CHECKS.length

export const check = (step, answers) => (
  Object.fromEntries(Object.entries(CHECKS[step]?.(answers) ?? {}).filter(([, problem]) => problem))
)

// The first step from `from` on that still needs an answer, or the last one.
export const nextStep = (answers, from = 0) => {
  let step = from
  while (step < LAST_STEP && !Object.keys(check(step, answers)).length) step += 1
  return step
}

// Where the finished request goes. There is no server yet, so it becomes a WhatsApp chat with the
// message typed, which the visitor sends. A server would take `answers` here instead.
export const requestLink = ({ service, day, time, name, phone, note }) => {
  const what = SERVICES.find(([key]) => key === service)[2]
  return whatsApp([
    what
      ? `Hello, I would like to book an appointment for ${what}.`
      : 'Hello, I would like to book an appointment. I am not sure which service I need.',
    '',
    `Name: ${name.trim()}`,
    `Phone: ${phone.trim()}`,
    `Preferred day: ${inWords(day)}`,
    `Preferred time: ${time}`,
    ...(note.trim() ? [`Note: ${note.trim()}`] : []),
  ].join('\n'))
}
