import { useEffect, useRef, useState } from 'react'
import DrawnEye from './DrawnEye.jsx'

const loadEye = () => import('./mountEyeball.js')

// `start` holds back the heavy shader work until the preloader has painted.
// The drawn eye fills the slot until the 3D eye renders, and stays if it cannot.
export default function Eyeball({ ref, start, awake, tilt, onSettled }) {
  const [rendered, setRendered] = useState(false)
  const awakeRef = useRef(awake)

  useEffect(() => {
    awakeRef.current = awake
  }, [awake])

  useEffect(() => {
    loadEye().catch(() => {}) // Download early; errors are reported when mounting.
  }, [])

  useEffect(() => {
    if (!start) return
    let cancelled = false
    let dispose
    const onReady = () => {
      if (cancelled) return
      setRendered(true)
      onSettled()
    }
    const onError = (error) => {
      if (cancelled) return
      console.error('Could not load the eye:', error)
      onSettled()
    }

    loadEye().then(({ mountEyeball }) => {
      if (cancelled) return
      dispose = mountEyeball(ref.current, {
        isAwake: () => awakeRef.current,
        getTilt: () => tilt.current,
        onReady,
        onError,
      })
    }).catch(onError)

    return () => {
      cancelled = true
      dispose?.()
    }
  }, [start, ref, tilt, onSettled])

  return (
    <span className="eyeball" ref={ref}>
      {!rendered && <DrawnEye />}
    </span>
  )
}
