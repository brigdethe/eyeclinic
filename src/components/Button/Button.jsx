import { useRef, useState } from 'react'
import './Button.css'

// Shared pill action. `as="span"` keeps the booking label inside a linked card
// decorative; links and form/menu buttons retain their native behaviour.
export default function Button({
  as, href, className = 'button', children, disabled = false, tabIndex,
  onPointerEnter, onPointerLeave, onPointerCancel, onFocus, onBlur, onClick, ...props
}) {
  const Component = as || (href ? 'a' : 'button')
  const [hovered, setHovered] = useState(false)
  const [focused, setFocused] = useState(false)
  const interacted = useRef(false)
  const blocked = disabled || props['aria-disabled'] === true || props['aria-disabled'] === 'true'
  const active = !blocked && (hovered || focused)

  return (
    <Component
      type={Component === 'button' ? 'button' : undefined}
      {...props}
      className={className}
      href={blocked ? undefined : href}
      disabled={Component === 'button' ? disabled : undefined}
      aria-disabled={blocked || undefined}
      tabIndex={blocked ? -1 : tabIndex}
      data-fill={blocked ? 'idle' : active ? 'enter' : interacted.current ? 'leave' : 'idle'}
      onPointerEnter={(event) => {
        onPointerEnter?.(event)
        if (blocked || event.defaultPrevented || event.pointerType === 'touch') return
        interacted.current = true
        setHovered(true)
      }}
      onPointerLeave={(event) => {
        setHovered(false)
        onPointerLeave?.(event)
      }}
      onPointerCancel={(event) => {
        setHovered(false)
        onPointerCancel?.(event)
      }}
      onFocus={(event) => {
        onFocus?.(event)
        if (blocked || event.defaultPrevented || !event.currentTarget.matches(':focus-visible')) return
        interacted.current = true
        setFocused(true)
      }}
      onBlur={(event) => {
        setFocused(false)
        onBlur?.(event)
      }}
      onClick={(event) => {
        if (blocked) { event.preventDefault(); return }
        onClick?.(event)
      }}
    >
      <span className="button-surface" aria-hidden="true" />
      <span className="button-label">{children}</span>
    </Component>
  )
}
