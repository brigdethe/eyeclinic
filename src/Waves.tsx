import { useLayoutEffect, useRef, useState } from 'react'
import { SvgWaves } from './SvgWaves'
import { startRibbonRenderer } from './ribbonRenderer'
import { requestedRenderer, type MotionState } from './rendererPolicy'
import type { Line } from './waves.ts'
import { setRendererInfo } from './perf'

export function useReducedMotion() {
  const [reduce, set] = useState(
    () => window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  )
  useLayoutEffect(() => {
    const media = window.matchMedia('(prefers-reduced-motion: reduce)')
    const update = () => set(media.matches)
    media.addEventListener('change', update)
    return () => media.removeEventListener('change', update)
  }, [])
  return reduce
}

function RibbonWaves({ lines, paused, states, onFailure, revealElapsed, externalBarrier }: {
  lines: Line[]; paused: boolean; states: { current: MotionState[] }
  revealElapsed: number; externalBarrier: boolean; onFailure: (reason: string) => void
}) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const engine = useRef<ReturnType<typeof startRibbonRenderer> | null>(null)
  useLayoutEffect(() => {
    try {
      engine.current = startRibbonRenderer(canvas.current!, { lines, paused, states: states.current, onFailure, revealElapsed, externalBarrier })
    } catch (error) {
      onFailure(error instanceof Error ? error.message : 'WebGL initialization failed')
    }
    return () => { engine.current?.destroy(); engine.current = null }
  }, [externalBarrier])
  useLayoutEffect(() => { engine.current?.setLines(lines) }, [lines])
  useLayoutEffect(() => { engine.current?.setPaused(paused) }, [paused])
  return <canvas ref={canvas} className="wave-canvas" data-renderer="webgl" aria-hidden="true" />
}

export function Waves({ lines, paused, revealElapsed = 500, externalBarrier = false }: { externalBarrier?: boolean; lines: Line[]; paused?: boolean; revealElapsed?: number }) {
  const reduced = useReducedMotion()
  const states = useRef<MotionState[]>([])
  const [fallback, setFallback] = useState<string | null>(null)
  const requested = requestedRenderer(window.location.search)
  const stopped = paused ?? reduced
  useLayoutEffect(() => { setRendererInfo({ paused: stopped }) }, [stopped])
  // Mutually exclusive trees: loss cancels the GPU loop before mounting SVG.
  // Motion state survives the switch. No automatic retry / context-loss loop.
  return requested === 'svg' || fallback ? (
    <SvgWaves lines={lines} paused={stopped} states={states} externalBarrier={externalBarrier} revealElapsed={revealElapsed} reason={fallback || 'requested'} />
  ) : (
    <RibbonWaves lines={lines} paused={stopped} states={states} externalBarrier={externalBarrier} revealElapsed={revealElapsed} onFailure={setFallback} />
  )
}
