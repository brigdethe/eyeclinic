import DrawnEye from '../Eyeball/DrawnEye.jsx'
import './EyeButton.css'

// A small control with an eye that looks where it leads: `look` is "left" or "right", and
// the eye sits on that side of the words. Add an `aria-label` that starts with the same
// words if they need more context.
export default function EyeButton({ look, children, ...props }) {
  return (
    <button className="eye-button" type="button" data-look={look} {...props}>
      <span className="eye-button-eye"><DrawnEye outline={12} /></span>
      {children}
    </button>
  )
}
