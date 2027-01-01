import Button from '../Button/Button.jsx'
import { useEffect, useRef } from 'react'
import { JOIN_VISIONCARE } from '../../contact.js'
import { photo } from '../../photos.js'
import './BookingPopup.css'

const KEY = 'booking-popup-seen'
const LEAVE_TIME = 500 // Matches BookingPopup.css.

// Private windows can refuse storage. The popup then just comes back on the next page load.
const seen = () => {
  try { return sessionStorage.getItem(KEY) === 'yes' } catch { return false }
}
const remember = () => {
  try { sessionStorage.setItem(KEY, 'yes') } catch { /* Nothing to remember it with. */ }
}

// The VisionCare offer in the middle of the screen, once a visit, when the visitor has seen the
// services. The page behind is dimmed and held still until it is closed: with Close, the
// Escape key, a press outside it, or by using its button.
export default function BookingPopup() {
  const ref = useRef(null)

  useEffect(() => {
    if (seen()) return
    const why = document.querySelector('#why')
    let timer = 0
    const show = () => {
      if (why.getBoundingClientRect().top > window.innerHeight * 0.3) return
      if (document.querySelector('.navbar[data-open="true"]')) return
      window.removeEventListener('scroll', wait)
      remember()
      ref.current.showModal()
      ref.current.getBoundingClientRect() // So that it starts from its hidden place.
      ref.current.dataset.open = ''
    }
    // Only once the page has come to rest, or it would stop a jump from the menu halfway.
    const wait = () => {
      clearTimeout(timer)
      timer = setTimeout(show, 400)
    }
    window.addEventListener('scroll', wait, { passive: true })
    return () => {
      clearTimeout(timer)
      window.removeEventListener('scroll', wait)
    }
  }, [])

  // Holds the page still without hiding its scrollbar, which would flash.
  useEffect(() => {
    const dialog = ref.current
    const hold = (event) => event.preventDefault()
    dialog.addEventListener('wheel', hold, { passive: false })
    dialog.addEventListener('touchmove', hold, { passive: false })
    return () => {
      dialog.removeEventListener('wheel', hold)
      dialog.removeEventListener('touchmove', hold)
    }
  }, [])

  const close = () => {
    delete ref.current.dataset.open
    setTimeout(() => ref.current?.close(), LEAVE_TIME)
  }

  return (
    <dialog
      className="booking-popup"
      aria-labelledby="booking-popup-title"
      ref={ref}
      onCancel={(event) => { event.preventDefault(); close() }}
      onClick={(event) => { if (event.target === ref.current) close() }}
    >
      <div className="booking-popup-box">
        <div className="booking-popup-photo">
          <img src={photo('img-2.jpg')} alt="A woman trying on eyeglasses" decoding="async" />
        </div>
        <div className="booking-popup-words">
          <h2 id="booking-popup-title">Your eye test, frame and lenses</h2>
          <div>
            <p className="booking-popup-price"><span>from</span> GHS&nbsp;600 <span>a year</span></p>
            <p>One payment covers all three with VisionCare membership.</p>
            <Button className="button button-large" href={JOIN_VISIONCARE} target="_blank" rel="noreferrer" onClick={close}>Join VisionCare Today</Button>
          </div>
        </div>
        <Button className="button booking-popup-close" type="button" onClick={close}>Close</Button>
      </div>
    </dialog>
  )
}
