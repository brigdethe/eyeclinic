// The eye from the Kountry logo, drawn in one colour: an outline and a solid iris the size of
// the 3D eye's. The small gap in the iris is the light it catches. `outline` is in the
// drawing's units, 200 across; 25 matches the letters of the preloader's text.
const VIEW = '-100 -100 200 200'

export default function DrawnEye({ outline = 25 }) {
  return (
    <span className="drawn-eye" aria-hidden="true">
      <svg viewBox={VIEW} fill="none" stroke="currentColor">
        <circle r={100 - outline / 2} strokeWidth={outline} />
      </svg>
      <svg className="drawn-eye-iris" viewBox={VIEW} fill="currentColor">
        <path fillRule="evenodd" d="M0-56a56 56 0 1 1 0 112a56 56 0 1 1 0-112ZM-19-34a15 15 0 1 0 0 30a15 15 0 1 0 0-30Z" />
      </svg>
    </span>
  )
}
