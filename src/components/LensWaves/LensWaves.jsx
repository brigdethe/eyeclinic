import { useEffect, useRef } from 'react'
import mountLensWaves from './mountLensWaves.js'
import { soft } from './waves.js'

// Thin lines that weave from the bottom left of their box to the top right, blurred at
// first and sharp from the middle on, as if through a lens. Decoration only. Size and place it with CSS;
// the lines take its `color`. They rest while not `awake`.
// `inPlace` makes them undulate where they are, without travelling, and `blurred` keeps them soft
// all along, with no sharp part.
export default function LensWaves({ className, awake = true, inPlace = false, blurred = false }) {
  const ref = useRef(null)
  const awakeRef = useRef(awake)

  useEffect(() => {
    awakeRef.current = awake
  }, [awake])

  useEffect(() => mountLensWaves(ref.current, { isAwake: () => awakeRef.current, shape: { inPlace, path: blurred ? soft : undefined } }), [inPlace, blurred])

  return <canvas className={className} ref={ref} aria-hidden="true" />
}
