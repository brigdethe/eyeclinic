import { useEffect, useRef } from 'react'
import Action from '../../components/Action/Action.jsx'
import Button from '../../components/Button/Button.jsx'
import { APPLY, ASK_ABOUT_ROLE, ROLE } from './careers.js'
import './RoleCard.css'

export default function RoleCard({ open, onClose }) {
  const ref = useRef(null)
  const timer = useRef(0)
  const closing = useRef(false)
  const backdropPress = useRef(false)

  useEffect(() => {
    if (!open) return
    const dialog = ref.current
    closing.current = false
    dialog.showModal()
    dialog.getBoundingClientRect()
    dialog.dataset.open = ''
    const holdBackdrop = (event) => {
      if (!event.target.closest('.career-role-scroll')) event.preventDefault()
    }
    dialog.addEventListener('wheel', holdBackdrop, { passive: false })
    dialog.addEventListener('touchmove', holdBackdrop, { passive: false })
    return () => {
      clearTimeout(timer.current)
      dialog.removeEventListener('wheel', holdBackdrop)
      dialog.removeEventListener('touchmove', holdBackdrop)
      delete dialog.dataset.open
      if (dialog.open) dialog.close()
    }
  }, [open])

  const close = () => {
    if (!ref.current.open || closing.current) return
    closing.current = true
    delete ref.current.dataset.open
    timer.current = setTimeout(() => ref.current?.close(),
      matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 500)
  }

  return (
    <dialog ref={ref} className="career-role-dialog" id="career-role-card" data-on="pale"
      aria-labelledby="career-role-title" aria-describedby="career-role-intro"
      onClose={onClose}
      onCancel={(event) => { event.preventDefault(); close() }}
      onPointerDown={(event) => { backdropPress.current = event.target === event.currentTarget }}
      onClick={(event) => { if (backdropPress.current && event.target === event.currentTarget) close() }}>
      <div className="career-role-header">
        <div>
          <p className="career-role-eyebrow">Job details</p>
          <h2 id="career-role-title">{ROLE.title}</h2>
          <p className="career-role-meta">{ROLE.location}</p>
        </div>
        <Button className="button career-role-close" onClick={close} autoFocus>Close</Button>
      </div>
      <div className="career-role-scroll">
        <p id="career-role-intro">Help develop business opportunities and maintain client relationships at Kountry Eyecare.</p>
        <h3>What you will do</h3>
        <ul className="careers-responsibilities">
          {ROLE.responsibilities.map((responsibility) => <li key={responsibility}>{responsibility}</li>)}
        </ul>
        <section className="careers-apply" aria-labelledby="career-apply-title">
          <h3 id="career-apply-title">How to apply</h3>
          <p>Send your CV to <a href={APPLY}>kountryeyecare@gmail.com</a>. You can also message us on <a href={ASK_ABOUT_ROLE} target="_blank" rel="noreferrer">+233 54 848 1866</a>.</p>
          <div className="careers-apply-actions">
            <Action href={APPLY}>Email Your CV</Action>
            <Action href={ASK_ABOUT_ROLE}>Ask About the Role</Action>
          </div>
          <p className="careers-apply-note">Attach your CV before sending your email.</p>
        </section>
      </div>
    </dialog>
  )
}
